from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Union
import uuid
from datetime import datetime
import shutil
import aiofiles
from urllib.parse import unquote
import xml.etree.ElementTree as ET
from xml.dom import minidom

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
from .db import db, client

# Create uploads directory
UPLOAD_DIR = Path("/app/uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

# Create instructions directory
INSTRUCTIONS_DIR = Path("/app/uploads/instructions")
INSTRUCTIONS_DIR.mkdir(exist_ok=True)

# Create the main app without a prefix
app = FastAPI()

# Serve uploaded files
app.mount("/uploads", StaticFiles(directory="/app/uploads"), name="uploads")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class CategoryCharacteristic(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # text, number, select, boolean
    required: bool = False
    options: List[str] = []  # for select type
    unit: Optional[str] = None  # for number type (e.g., "kg", "cm")

class Category(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    parent_id: Optional[str] = None
    characteristics: List[CategoryCharacteristic] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)

class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    parent_id: Optional[str] = None
    characteristics: List[CategoryCharacteristic] = []

class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    parent_id: Optional[str] = None
    characteristics: Optional[List[CategoryCharacteristic]] = None

class ProductImage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    url: str
    alt_text: Optional[str] = None
    is_primary: bool = False

class ProductInstruction(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    url: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)

class Product(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    price: float
    sku: str
    brand: Optional[str] = None
    category_id: Optional[str] = None
    images: List[ProductImage] = []
    instructions: List[ProductInstruction] = []
    attributes: Dict[str, Any] = {}
    characteristic_values: Dict[str, Any] = {}  # Values for category characteristics
    status: str = "active"  # active, inactive, draft
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    price: float
    sku: str
    brand: Optional[str] = None
    category_id: Optional[str] = None
    attributes: Dict[str, Any] = {}
    characteristic_values: Dict[str, Any] = {}
    status: str = "active"

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    sku: Optional[str] = None
    brand: Optional[str] = None
    category_id: Optional[str] = None
    attributes: Optional[Dict[str, Any]] = None
    characteristic_values: Optional[Dict[str, Any]] = None
    status: Optional[str] = None

class ProductWithCategory(Product):
    category_name: Optional[str] = None

class XMLExportConfig(BaseModel):
    brands: List[str] = []
    category_ids: List[str] = []
    include_images: bool = True
    include_characteristics: bool = True
    include_instructions: bool = True

# Category endpoints
@api_router.get("/categories", response_model=List[Category])
async def get_categories():
    categories = await db.categories.find().to_list(1000)
    return [Category(**category) for category in categories]

@api_router.post("/categories", response_model=Category)
async def create_category(category: CategoryCreate):
    category_dict = category.dict()
    category_obj = Category(**category_dict)
    await db.categories.insert_one(category_obj.dict())
    return category_obj

@api_router.get("/categories/{category_id}", response_model=Category)
async def get_category(category_id: str):
    category = await db.categories.find_one({"id": category_id})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    return Category(**category)

@api_router.put("/categories/{category_id}", response_model=Category)
async def update_category(category_id: str, category_update: CategoryUpdate):
    category = await db.categories.find_one({"id": category_id})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    update_data = {k: v for k, v in category_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    
    await db.categories.update_one({"id": category_id}, {"$set": update_data})
    updated_category = await db.categories.find_one({"id": category_id})
    return Category(**updated_category)

@api_router.delete("/categories/{category_id}")
async def delete_category(category_id: str):
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted successfully"}

# Category characteristics endpoints
@api_router.post("/categories/{category_id}/characteristics")
async def add_category_characteristic(category_id: str, characteristic: CategoryCharacteristic):
    category = await db.categories.find_one({"id": category_id})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    await db.categories.update_one(
        {"id": category_id},
        {"$push": {"characteristics": characteristic.dict()}}
    )
    
    return characteristic

@api_router.put("/categories/{category_id}/characteristics/{characteristic_id}")
async def update_category_characteristic(category_id: str, characteristic_id: str, characteristic: CategoryCharacteristic):
    result = await db.categories.update_one(
        {"id": category_id, "characteristics.id": characteristic_id},
        {"$set": {"characteristics.$": characteristic.dict()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Category or characteristic not found")
    
    return characteristic

@api_router.delete("/categories/{category_id}/characteristics/{characteristic_id}")
async def delete_category_characteristic(category_id: str, characteristic_id: str):
    result = await db.categories.update_one(
        {"id": category_id},
        {"$pull": {"characteristics": {"id": characteristic_id}}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Category or characteristic not found")
    
    return {"message": "Characteristic deleted successfully"}

# Product endpoints
@api_router.get("/products", response_model=List[ProductWithCategory])
async def get_products(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    category_id: Optional[str] = Query(None),
    brand: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None)
):
    filter_dict = {}
    
    if category_id:
        filter_dict["category_id"] = category_id
        
    if brand:
        filter_dict["brand"] = {"$regex": brand, "$options": "i"}
    
    if status:
        filter_dict["status"] = status
    
    if search:
        filter_dict["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"sku": {"$regex": search, "$options": "i"}},
            {"brand": {"$regex": search, "$options": "i"}}
        ]
    
    products = await db.products.find(filter_dict).skip(skip).limit(limit).to_list(limit)
    
    # Get category names
    category_ids = [p.get("category_id") for p in products if p.get("category_id")]
    categories_data = {}
    if category_ids:
        categories = await db.categories.find({"id": {"$in": category_ids}}).to_list(1000)
        categories_data = {cat["id"]: cat["name"] for cat in categories}
    
    result = []
    for product in products:
        product_with_category = ProductWithCategory(**product)
        if product.get("category_id"):
            product_with_category.category_name = categories_data.get(product["category_id"])
        result.append(product_with_category)
    
    return result

@api_router.post("/products", response_model=Product)
async def create_product(product: ProductCreate):
    # Check if SKU already exists
    existing_product = await db.products.find_one({"sku": product.sku})
    if existing_product:
        raise HTTPException(status_code=400, detail="Product with this SKU already exists")
    
    product_dict = product.dict()
    product_obj = Product(**product_dict)
    await db.products.insert_one(product_obj.dict())
    return product_obj

@api_router.get("/products/{product_id}", response_model=ProductWithCategory)
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product_with_category = ProductWithCategory(**product)
    
    if product.get("category_id"):
        category = await db.categories.find_one({"id": product["category_id"]})
        if category:
            product_with_category.category_name = category["name"]
    
    return product_with_category

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product_update: ProductUpdate):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    update_data = {k: v for k, v in product_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.utcnow()
    
    # Check SKU uniqueness if updating SKU
    if "sku" in update_data:
        existing_product = await db.products.find_one({"sku": update_data["sku"], "id": {"$ne": product_id}})
        if existing_product:
            raise HTTPException(status_code=400, detail="Product with this SKU already exists")
    
    await db.products.update_one({"id": product_id}, {"$set": update_data})
    updated_product = await db.products.find_one({"id": product_id})
    return Product(**updated_product)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

# Image upload endpoint
@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    if not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Generate unique filename
    file_extension = file.filename.split('.')[-1]
    unique_filename = f"{str(uuid.uuid4())}.{file_extension}"
    file_path = UPLOAD_DIR / unique_filename
    
    # Save file
    async with aiofiles.open(file_path, 'wb') as f:
        content = await file.read()
        await f.write(content)
    
    # Return URL
    file_url = f"/uploads/{unique_filename}"
    return {"url": file_url, "filename": unique_filename}

# Instruction upload endpoint
@api_router.post("/upload/instruction")
async def upload_instruction(file: UploadFile = File(...)):
    # Accept PDF, DOC, DOCX, TXT files
    allowed_types = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="File must be PDF, DOC, DOCX, or TXT")
    
    # Generate unique filename
    file_extension = file.filename.split('.')[-1]
    unique_filename = f"{str(uuid.uuid4())}.{file_extension}"
    file_path = INSTRUCTIONS_DIR / unique_filename
    
    # Save file
    content = await file.read()
    async with aiofiles.open(file_path, 'wb') as f:
        await f.write(content)
    
    # Return file info
    file_url = f"/uploads/instructions/{unique_filename}"
    return {
        "url": file_url,
        "filename": file.filename,
        "unique_filename": unique_filename,
        "file_size": len(content),
        "mime_type": file.content_type
    }

# Add image to product
@api_router.post("/products/{product_id}/images")
async def add_product_image(
    product_id: str,
    url: str = Form(...),
    alt_text: str = Form(None),
    is_primary: bool = Form(False)
):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # If setting as primary, unset other primary images
    if is_primary:
        await db.products.update_one(
            {"id": product_id},
            {"$set": {"images.$[].is_primary": False}}
        )
    
    new_image = ProductImage(url=url, alt_text=alt_text, is_primary=is_primary)
    
    await db.products.update_one(
        {"id": product_id},
        {"$push": {"images": new_image.dict()}}
    )
    
    return new_image

# Add instruction to product
@api_router.post("/products/{product_id}/instructions")
async def add_product_instruction(
    product_id: str,
    url: str = Form(...),
    filename: str = Form(...),
    file_size: int = Form(None),
    mime_type: str = Form(None)
):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    new_instruction = ProductInstruction(
        filename=filename,
        url=url,
        file_size=file_size,
        mime_type=mime_type
    )
    
    await db.products.update_one(
        {"id": product_id},
        {"$push": {"instructions": new_instruction.dict()}}
    )
    
    return new_instruction

# Delete product image
@api_router.delete("/products/{product_id}/images/{image_id}")
async def delete_product_image(product_id: str, image_id: str):
    result = await db.products.update_one(
        {"id": product_id},
        {"$pull": {"images": {"id": image_id}}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Product or image not found")
    
    return {"message": "Image deleted successfully"}

# Delete product instruction
@api_router.delete("/products/{product_id}/instructions/{instruction_id}")
async def delete_product_instruction(product_id: str, instruction_id: str):
    result = await db.products.update_one(
        {"id": product_id},
        {"$pull": {"instructions": {"id": instruction_id}}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Product or instruction not found")
    
    return {"message": "Instruction deleted successfully"}

# Get brands list
@api_router.get("/brands")
async def get_brands():
    brands = await db.products.distinct("brand", {"brand": {"$ne": None, "$ne": ""}})
    return sorted(brands)

# Statistics endpoint
@api_router.get("/stats")
async def get_stats():
    total_products = await db.products.count_documents({})
    total_categories = await db.categories.count_documents({})
    active_products = await db.products.count_documents({"status": "active"})
    draft_products = await db.products.count_documents({"status": "draft"})
    total_brands = len(await db.products.distinct("brand", {"brand": {"$ne": None, "$ne": ""}}))
    
    return {
        "total_products": total_products,
        "total_categories": total_categories,
        "active_products": active_products,
        "draft_products": draft_products,
        "total_brands": total_brands
    }

# XML Export endpoint
@api_router.get("/export/xml")
async def export_xml(
    brands: Optional[str] = Query(None, description="Comma-separated list of brands"),
    category_ids: Optional[str] = Query(None, description="Comma-separated list of category IDs"),
    include_images: bool = Query(True),
    include_characteristics: bool = Query(True),
    include_instructions: bool = Query(True)
):
    # Build filter
    filter_dict = {"status": "active"}
    
    if brands:
        brand_list = [b.strip() for b in brands.split(',') if b.strip()]
        filter_dict["brand"] = {"$in": brand_list}
    
    if category_ids:
        category_list = [c.strip() for c in category_ids.split(',') if c.strip()]
        filter_dict["category_id"] = {"$in": category_list}
    
    # Get products
    products = await db.products.find(filter_dict).to_list(10000)
    
    # Get categories for characteristics
    categories_dict = {}
    if include_characteristics:
        categories = await db.categories.find().to_list(1000)
        categories_dict = {cat["id"]: cat for cat in categories}
    
    # Create XML
    root = ET.Element("products")
    root.set("generated", datetime.utcnow().isoformat())
    root.set("total", str(len(products)))
    
    for product_data in products:
        product_elem = ET.SubElement(root, "product")
        product_elem.set("id", product_data["id"])
        
        # Basic info
        ET.SubElement(product_elem, "name").text = product_data["name"]
        ET.SubElement(product_elem, "description").text = product_data.get("description", "")
        ET.SubElement(product_elem, "price").text = str(product_data["price"])
        ET.SubElement(product_elem, "sku").text = product_data["sku"]
        ET.SubElement(product_elem, "brand").text = product_data.get("brand", "")
        ET.SubElement(product_elem, "status").text = product_data["status"]
        
        # Category info
        if product_data.get("category_id") and product_data["category_id"] in categories_dict:
            category_elem = ET.SubElement(product_elem, "category")
            category_data = categories_dict[product_data["category_id"]]
            category_elem.set("id", category_data["id"])
            category_elem.text = category_data["name"]
        
        # Images
        if include_images and product_data.get("images"):
            images_elem = ET.SubElement(product_elem, "images")
            for image in product_data["images"]:
                image_elem = ET.SubElement(images_elem, "image")
                image_elem.set("id", image["id"])
                image_elem.set("primary", str(image.get("is_primary", False)).lower())
                image_elem.text = image["url"]
                if image.get("alt_text"):
                    image_elem.set("alt", image["alt_text"])
        
        # Instructions
        if include_instructions and product_data.get("instructions"):
            instructions_elem = ET.SubElement(product_elem, "instructions")
            for instruction in product_data["instructions"]:
                instruction_elem = ET.SubElement(instructions_elem, "instruction")
                instruction_elem.set("id", instruction["id"])
                instruction_elem.set("filename", instruction["filename"])
                instruction_elem.set("size", str(instruction.get("file_size", 0)))
                instruction_elem.text = instruction["url"]
        
        # Characteristics
        if include_characteristics and product_data.get("characteristic_values"):
            characteristics_elem = ET.SubElement(product_elem, "characteristics")
            for char_id, value in product_data["characteristic_values"].items():
                char_elem = ET.SubElement(characteristics_elem, "characteristic")
                char_elem.set("id", char_id)
                char_elem.text = str(value)
        
        # Custom attributes
        if product_data.get("attributes"):
            attributes_elem = ET.SubElement(product_elem, "attributes")
            for attr_name, attr_value in product_data["attributes"].items():
                attr_elem = ET.SubElement(attributes_elem, "attribute")
                attr_elem.set("name", attr_name)
                attr_elem.text = str(attr_value)
    
    # Pretty print XML
    xml_str = minidom.parseString(ET.tostring(root)).toprettyxml(indent="  ")
    
    return Response(content=xml_str, media_type="application/xml")

# Include the router in the main app
from .sales import sales_router
app.include_router(api_router)
app.include_router(sales_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()