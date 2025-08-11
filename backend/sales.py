from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from pathlib import Path
import hashlib
import pandas as pd
import numpy as np
import os
import io
from fastapi.responses import StreamingResponse, JSONResponse
from sklearn.linear_model import LinearRegression
from .db import db

SALES_DIR = Path(os.environ.get("SALES_DIR", "/app/uploads/sales"))
SALES_DIR.mkdir(parents=True, exist_ok=True)

sales_router = APIRouter(prefix="/api")

# ---- Models ----
class SalesIngestResult(BaseModel):
    processed: int
    skipped: int
    files: List[str]

class SalesAggregatePoint(BaseModel):
    period: str
    total_sales: float
    total_qty: float
    avg_discount_pct: float
    total_margin_ric: float
    total_margin_counterparty: float

class Recommendation(BaseModel):
    item_name: str
    brand: Optional[str]
    date: datetime
    quantity: float
    stock_qty: float
    avg_daily_sales_30d: Optional[float] = None
    recommendation: str
    reason: str

# ---- Helpers ----
COLUMN_ALIASES = {
    "brand": ["Номенклатура.Бренд", "Бренд"],
    "item_name": ["Номенклатура", "Номенклатура.Наименование", "Номенклатура (товар)"],
    "quantity": ["Количество (в базовых единицах)", "Количество", "Кол-во"],
    "discount_pct": ["% скидки", "Скидка %"],
    "sale_amount": ["Сумма продажи", "Выручка", "Сумма"],
    "stock_qty": ["Количество остаток", "Остаток кол-во"],
    "price_ric": ["Цена номенклатуры (1.РИЦ)", "Цена РИЦ"],
    "stock_value_ric": ["Сумма остатка в ценах номенклатуры (1.РИЦ)", "Остаток сумма РИЦ"],
    "price_counterparty": ["Цена контрагента", "Цена контр."],
    "stock_value_counterparty": ["Сумма остатка в ценах контрагента", "Остаток сумма контр."]
}

def find_header_row(df: pd.DataFrame) -> int:
    for idx in range(min(20, len(df))):
        row_values = df.iloc[idx].astype(str).tolist()
        joined = " ".join(row_values)
        if "Номенклатура" in joined or "Бренд" in joined:
            return idx
    return 0

def normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    col_map: Dict[str, str] = {}
    lower_cols = {str(c).strip(): i for i, c in enumerate(df.columns)}
    for key, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            for col_name in lower_cols.keys():
                if alias.lower() == str(col_name).lower():
                    col_map[col_name] = key
    df = df.rename(columns=col_map)
    return df

def coerce_numeric(series: pd.Series) -> pd.Series:
    return pd.to_numeric(series, errors="coerce").fillna(0.0)

async def upsert_sale_row(row: Dict[str, Any], report_date: datetime, file_name: str, row_index: int) -> None:
    key_hash = hashlib.sha256(f"{file_name}|{row.get('brand','')}|{row.get('item_name','')}|{report_date.date()}|{row_index}".encode("utf-8")).hexdigest()
    doc = {
        "_key": key_hash,
        "date": report_date,
        "file": file_name,
        "brand": row.get("brand"),
        "item_name": row.get("item_name"),
        "quantity": float(row.get("quantity", 0.0)),
        "discount_pct": float(row.get("discount_pct", 0.0)),
        "sale_amount": float(row.get("sale_amount", 0.0)),
        "stock_qty": float(row.get("stock_qty", 0.0)),
        "price_ric": float(row.get("price_ric", 0.0)),
        "stock_value_ric": float(row.get("stock_value_ric", 0.0)),
        "price_counterparty": float(row.get("price_counterparty", 0.0)),
        "stock_value_counterparty": float(row.get("stock_value_counterparty", 0.0)),
    }
    await db.sales.update_one({"_key": key_hash}, {"$set": doc}, upsert=True)

async def mark_file_processed(path: Path, report_date: datetime, rows: int):
    stat = path.stat()
    await db.sales_processed.update_one(
        {"file": str(path.name)},
        {
            "$set": {
                "file": str(path.name),
                "size": stat.st_size,
                "mtime": stat.st_mtime,
                "processed_at": datetime.utcnow(),
                "report_date": report_date,
                "rows": rows,
            }
        },
        upsert=True,
    )

async def is_file_processed(path: Path) -> bool:
    rec = await db.sales_processed.find_one({"file": path.name})
    if not rec:
        return False
    try:
        stat = path.stat()
        return rec.get("size") == stat.st_size and abs(rec.get("mtime", 0) - stat.st_mtime) < 1
    except FileNotFoundError:
        return False

# ---- Ingestion ----
@sales_router.post("/sales/scan", response_model=SalesIngestResult)
async def scan_sales_directory(force: bool = Query(False)):
    processed_files: List[str] = []
    skipped = 0
    count = 0
    for path in sorted(SALES_DIR.glob("*.xlsx")):
        if not force and await is_file_processed(path):
            skipped += 1
            continue
        try:
            # Read raw
            raw = pd.read_excel(path, header=None, engine="openpyxl")
            header_row = find_header_row(raw)
            data = pd.read_excel(path, header=header_row, engine="openpyxl")
            data = normalize_columns(data)
            # Clean
            if "item_name" in data.columns:
                data = data[~data["item_name"].astype(str).str.contains("Итого", case=False, na=False)]
                data = data[data["item_name"].notna()]
            # Coerce numbers
            for col in [
                "quantity","discount_pct","sale_amount","stock_qty","price_ric",
                "stock_value_ric","price_counterparty","stock_value_counterparty"]:
                if col in data.columns:
                    data[col] = coerce_numeric(data[col])
            # Determine report date
            report_date = infer_date_from_filename(path.name) or datetime.fromtimestamp(path.stat().st_mtime)
            # Upsert rows
            data_records = data.to_dict(orient="records")
            for i, row in enumerate(data_records):
                await upsert_sale_row(row, report_date, path.name, i)
                count += 1
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Ошибка обработки файла {path.name}: {e}")
        await mark_file_processed(path, report_date, len(data_records))
        processed_files.append(path.name)
    return SalesIngestResult(processed=count, skipped=skipped, files=processed_files)

def infer_date_from_filename(name: str) -> Optional[datetime]:
    stem = Path(name).stem
    # try dd or dd.mm.yyyy patterns
    import re
    patterns = [
        r"(?P<d>\d{2})[._-](?P<m>\d{2})[._-](?P<y>\d{4})",
        r"(?P<d>\d{1,2})"
    ]
    for pat in patterns:
        m = re.search(pat, stem)
        if m and "y" in m.groupdict():
            try:
                return datetime(int(m.group("y")), int(m.group("m")), int(m.group("d")))
            except Exception:
                continue
        if m and m.group("d").isdigit() and 1 <= int(m.group("d")) <= 31:
            # fallback to current month/year
            now = datetime.utcnow()
            try:
                return datetime(now.year, now.month, int(m.group("d")))
            except Exception:
                continue
    return None

# ---- Analytics ----
@sales_router.get("/sales/aggregate", response_model=List[SalesAggregatePoint])
async def aggregate_sales(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    group_by: str = Query("day", regex="^(day|week|month)$"),
    brand: Optional[str] = None,
):
    match: Dict[str, Any] = {}
    if date_from or date_to:
        match["date"] = {}
        if date_from:
            match["date"]["$gte"] = datetime.fromisoformat(date_from)
        if date_to:
            match["date"]["$lte"] = datetime.fromisoformat(date_to)
    if brand:
        match["brand"] = brand

    if group_by == "day":
        date_fmt = "%Y-%m-%d"
        group_id = {"$dateToString": {"format": date_fmt, "date": "$date"}}
    elif group_by == "week":
        group_id = {"$concat": [
            {"$toString": {"$isoWeekYear": "$date"}}, "-W",
            {"$toString": {"$isoWeek": "$date"}}
        ]}
    else:
        date_fmt = "%Y-%m"
        group_id = {"$dateToString": {"format": date_fmt, "date": "$date"}}

    pipeline = [
        {"$match": match} if match else {"$match": {"_key": {"$exists": True}}},
        {"$group": {
            "_id": group_id,
            "total_sales": {"$sum": "$sale_amount"},
            "total_qty": {"$sum": "$quantity"},
            "avg_discount_pct": {"$avg": "$discount_pct"},
            "total_margin_ric": {"$sum": {"$subtract": ["$sale_amount", {"$multiply": ["$quantity", {"$ifNull": ["$price_ric", 0]}]}]}},
            "total_margin_counterparty": {"$sum": {"$subtract": ["$sale_amount", {"$multiply": ["$quantity", {"$ifNull": ["$price_counterparty", 0]}]}]}},
        }},
        {"$sort": {"_id": 1}},
    ]
    rows = await db.sales.aggregate(pipeline).to_list(10000)
    return [
        SalesAggregatePoint(
            period=r.get("_id"),
            total_sales=r.get("total_sales", 0.0) or 0.0,
            total_qty=r.get("total_qty", 0.0) or 0.0,
            avg_discount_pct=r.get("avg_discount_pct", 0.0) or 0.0,
            total_margin_ric=r.get("total_margin_ric", 0.0) or 0.0,
            total_margin_counterparty=r.get("total_margin_counterparty", 0.0) or 0.0,
        ) for r in rows
    ]

@sales_router.get("/sales/brands")
async def sales_by_brand(date_from: Optional[str] = None, date_to: Optional[str] = None):
    match: Dict[str, Any] = {}
    if date_from or date_to:
        match["date"] = {}
        if date_from:
            match["date"]["$gte"] = datetime.fromisoformat(date_from)
        if date_to:
            match["date"]["$lte"] = datetime.fromisoformat(date_to)
    pipeline = [
        {"$match": match} if match else {"$match": {"_key": {"$exists": True}}},
        {"$group": {
            "_id": {"brand": "$brand"},
            "total_sales": {"$sum": "$sale_amount"},
            "total_qty": {"$sum": "$quantity"}
        }},
        {"$sort": {"total_sales": -1}}
    ]
    rows = await db.sales.aggregate(pipeline).to_list(1000)
    return [{"brand": r["_id"].get("brand") or "—", "total_sales": r["total_sales"], "total_qty": r["total_qty"]} for r in rows]

@sales_router.get("/sales/top-items")
async def top_items(limit: int = 20, date_from: Optional[str] = None, date_to: Optional[str] = None, brand: Optional[str] = None):
    match: Dict[str, Any] = {}
    if date_from or date_to:
        match["date"] = {}
        if date_from:
            match["date"]["$gte"] = datetime.fromisoformat(date_from)
        if date_to:
            match["date"]["$lte"] = datetime.fromisoformat(date_to)
    if brand:
        match["brand"] = brand
    pipeline = [
        {"$match": match} if match else {"$match": {"_key": {"$exists": True}}},
        {"$group": {
            "_id": {"item_name": "$item_name", "brand": "$brand"},
            "total_sales": {"$sum": "$sale_amount"},
            "total_qty": {"$sum": "$quantity"}
        }},
        {"$sort": {"total_sales": -1}},
        {"$limit": int(limit)}
    ]
    rows = await db.sales.aggregate(pipeline).to_list(limit)
    return [{"item_name": r["_id"]["item_name"], "brand": r["_id"].get("brand"), "total_sales": r["total_sales"], "total_qty": r["total_qty"]} for r in rows]

@sales_router.get("/sales/recommendations", response_model=List[Recommendation])
async def get_recommendations(threshold_qty: float = 1.0, stock_high_ratio: float = 0.5):
    # compute avg daily sales for last 30 days per item
    since = datetime.utcnow() - pd.Timedelta(days=30)
    pipeline = [
        {"$match": {"date": {"$gte": since}}},
        {"$group": {
            "_id": {"item_name": "$item_name", "brand": "$brand"},
            "avg_daily_qty": {"$avg": "$quantity"},
            "last_stock": {"$last": "$stock_qty"},
            "last_date": {"$max": "$date"}
        }},
        {"$sort": {"avg_daily_qty": 1}}
    ]
    rows = await db.sales.aggregate(pipeline).to_list(10000)
    recs: List[Recommendation] = []
    for r in rows:
        avg_daily = float(r.get("avg_daily_qty") or 0.0)
        stock = float(r.get("last_stock") or 0.0)
        if avg_daily < max(threshold_qty, 0.0001) and stock > stock_high_ratio * max(avg_daily * 30.0, 1.0):
            recs.append(Recommendation(
                item_name=r["_id"]["item_name"],
                brand=r["_id"].get("brand"),
                date=r.get("last_date") or datetime.utcnow(),
                quantity=avg_daily,
                stock_qty=stock,
                avg_daily_sales_30d=avg_daily,
                recommendation="Провести акцию",
                reason="Низкие продажи за 30 дней при высоких остатках"
            ))
    return recs

@sales_router.get("/sales/search")
async def search_sales(q: str, limit: int = 100):
    regex = {"$regex": q, "$options": "i"}
    cursor = db.sales.find({"$or": [{"item_name": regex}, {"brand": regex}]}, {"_id": 0}).limit(int(limit))
    rows = await cursor.to_list(limit)
    return rows

# ---- Forecast ----
@sales_router.get("/sales/forecast")
async def forecast_item(item_name: str, brand: Optional[str] = None):
    match = {"item_name": item_name}
    if brand:
        match["brand"] = brand
    rows = await db.sales.find(match, {"date": 1, "quantity": 1, "_id": 0}).sort("date", 1).to_list(10000)
    if len(rows) < 5:
        raise HTTPException(status_code=400, detail="Недостаточно данных для прогноза")
    X = np.array([(r["date"].timestamp(),) for r in rows])
    y = np.array([r["quantity"] for r in rows])
    model = LinearRegression().fit(X, y)
    future_dates = [datetime.utcnow() + pd.Timedelta(days=i) for i in range(1, 8)]
    X_future = np.array([(d.timestamp(),) for d in future_dates])
    y_pred = model.predict(X_future)
    return {
        "item_name": item_name,
        "brand": brand,
        "dates": [d.isoformat() for d in future_dates],
        "predicted_qty": [max(0.0, float(v)) for v in y_pred.tolist()],
    }

# ---- Reports ----
@sales_router.get("/sales/report.xlsx")
async def sales_report_xlsx(date_from: Optional[str] = None, date_to: Optional[str] = None):
    match: Dict[str, Any] = {}
    if date_from or date_to:
        match["date"] = {}
        if date_from:
            match["date"]["$gte"] = datetime.fromisoformat(date_from)
        if date_to:
            match["date"]["$lte"] = datetime.fromisoformat(date_to)
    rows = await db.sales.find(match, {"_id": 0}).to_list(100000)
    df = pd.DataFrame(rows)
    bio = io.BytesIO()
    with pd.ExcelWriter(bio, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Sales")
    bio.seek(0)
    return StreamingResponse(bio, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", headers={"Content-Disposition": "attachment; filename=report.xlsx"})

@sales_router.get("/sales/report.pdf")
async def sales_report_pdf():
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.pdfgen import canvas
        from reportlab.lib.units import cm
    except Exception:
        raise HTTPException(status_code=500, detail="ReportLab не установлен")
    # simple summary
    pipeline = [
        {"$group": {"_id": None, "total_sales": {"$sum": "$sale_amount"}, "total_qty": {"$sum": "$quantity"}}}
    ]
    rows = await db.sales.aggregate(pipeline).to_list(1)
    total_sales = rows[0]["total_sales"] if rows else 0
    total_qty = rows[0]["total_qty"] if rows else 0

    bio = io.BytesIO()
    c = canvas.Canvas(bio, pagesize=A4)
    width, height = A4
    c.setFont("Helvetica-Bold", 16)
    c.drawString(2*cm, height - 2*cm, "Отчет по продажам")
    c.setFont("Helvetica", 12)
    c.drawString(2*cm, height - 3*cm, f"Итого выручка: {total_sales:,.2f}")
    c.drawString(2*cm, height - 3.7*cm, f"Итого количество: {total_qty:,.2f}")
    c.showPage()
    c.save()
    bio.seek(0)
    return StreamingResponse(bio, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=report.pdf"})