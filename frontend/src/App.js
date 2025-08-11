import React, { useState, useEffect } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Plus, Search, Package, Grid3x3, BarChart3, Settings, Upload, Edit, Trash2, Eye, Filter, FileText, Download, Copy, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Textarea } from "./components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./components/ui/table";
import { Badge } from "./components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Checkbox } from "./components/ui/checkbox";
import { Separator } from "./components/ui/separator";
import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "";
const API = `${BACKEND_URL}/api`;

// Main App Component
function App() {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <div className="App">
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/*" element={<PIMSystem activeTab={activeTab} setActiveTab={setActiveTab} />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

// Main PIM System Component
const PIMSystem = ({ activeTab, setActiveTab }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Package className="h-8 w-8 text-indigo-600" />
                <h1 className="text-2xl font-bold text-gray-900">PIM System</h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Система управления продуктами</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar Navigation */}
        <nav className="w-64 bg-white shadow-lg h-screen sticky top-0">
          <div className="p-6">
            <ul className="space-y-2">
              <li>
                <Button
                  variant={activeTab === "dashboard" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveTab("dashboard")}
                >
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Панель управления
                </Button>
              </li>
              <li>
                <Button
                  variant={activeTab === "products" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveTab("products")}
                >
                  <Package className="mr-2 h-4 w-4" />
                  Продукты
                </Button>
              </li>
              <li>
                <Button
                  variant={activeTab === "categories" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveTab("categories")}
                >
                  <Grid3x3 className="mr-2 h-4 w-4" />
                  Категории
                </Button>
              </li>
              <li>
                <Button
                  variant={activeTab === "export" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveTab("export")}
                >
                  <Download className="mr-2 h-4 w-4" />
                  XML Выгрузка
                </Button>
              </li>
              <li>
                <Button
                  variant={activeTab === "sales" ? "default" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setActiveTab("sales")}
                >
                  <BarChart3 className="mr-2 h-4 w-4" />
                  Продажи
                </Button>
              </li>
            </ul>
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {activeTab === "dashboard" && <Dashboard />}
          {activeTab === "products" && <ProductsPage />}
          {activeTab === "categories" && <CategoriesPage />}
          {activeTab === "export" && <XMLExportPage />}
          {activeTab === "sales" && <SalesPage />}
        </main>
      </div>
    </div>
  );
};

// Dashboard Component
const Dashboard = () => {
  const [stats, setStats] = useState({});
  const [recentProducts, setRecentProducts] = useState([]);

  useEffect(() => {
    fetchStats();
    fetchRecentProducts();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const fetchRecentProducts = async () => {
    try {
      const response = await axios.get(`${API}/products?limit=5`);
      setRecentProducts(response.data);
    } catch (error) {
      console.error("Error fetching recent products:", error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-8 text-white overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-20"></div>
        <div className="relative z-10">
          <h2 className="text-3xl font-bold mb-4">Добро пожаловать в PIM систему</h2>
          <p className="text-indigo-100 mb-6">Эффективное управление каталогом продуктов и контентом</p>
          <div className="flex space-x-4">
            <Button variant="secondary" className="bg-white text-indigo-600 hover:bg-gray-100">
              <Plus className="mr-2 h-4 w-4" />
              Добавить продукт
            </Button>
          </div>
        </div>
        <div className="absolute top-4 right-4 opacity-20">
          <img 
            src="https://images.unsplash.com/photo-1599658880436-c61792e70672?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwyfHxlY29tbWVyY2V8ZW58MHx8fHwxNzU0NjMzODYwfDA&ixlib=rb-4.1.0&q=85"
            alt="Dashboard"
            className="w-32 h-32 object-cover rounded-lg"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Всего продуктов</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_products || 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Категорий</CardTitle>
            <Grid3x3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_categories || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Брендов</CardTitle>
            <Badge variant="default" className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.total_brands || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Активные</CardTitle>
            <Badge variant="default" className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active_products || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Черновики</CardTitle>
            <Badge variant="secondary" className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.draft_products || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Products */}
      <Card>
        <CardHeader>
          <CardTitle>Последние продукты</CardTitle>
          <CardDescription>Недавно добавленные или обновленные продукты</CardDescription>
        </CardHeader>
        <CardContent>
          {recentProducts.length > 0 ? (
            <div className="space-y-4">
              {recentProducts.map((product) => (
                <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    {product.images.length > 0 && (
                      <img
                        src={`${BACKEND_URL}${product.images.find(img => img.is_primary)?.url || product.images[0]?.url}`}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded"
                      />
                    )}
                    <div>
                      <h4 className="font-medium">{product.name}</h4>
                      <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                      {product.brand && <p className="text-sm text-blue-600">Бренд: {product.brand}</p>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{product.price.toFixed(2)} ₽</p>
                    <Badge variant={product.status === "active" ? "default" : "secondary"}>
                      {product.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">Продукты не найдены</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Products Page Component
const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [brandFilter, setBrandFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchBrands();
  }, [searchTerm, categoryFilter, brandFilter, statusFilter]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (categoryFilter && categoryFilter !== "all") params.append("category_id", categoryFilter);
      if (brandFilter && brandFilter !== "all") params.append("brand", brandFilter);
      if (statusFilter && statusFilter !== "all") params.append("status", statusFilter);

      const response = await axios.get(`${API}/products?${params.toString()}`);
      setProducts(response.data);
    } catch (error) {
      console.error("Error fetching products:", error);
      toast.error("Ошибка загрузки продуктов");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const fetchBrands = async () => {
    try {
      const response = await axios.get(`${API}/brands`);
      setBrands(response.data);
    } catch (error) {
      console.error("Error fetching brands:", error);
    }
  };

  const deleteProduct = async (productId) => {
    if (!window.confirm("Вы уверены, что хотите удалить этот продукт?")) return;

    try {
      await axios.delete(`${API}/products/${productId}`);
      toast.success("Продукт удален");
      fetchProducts();
    } catch (error) {
      console.error("Error deleting product:", error);
      toast.error("Ошибка удаления продукта");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">Управление продуктами</h2>
        <ProductFormDialog onSuccess={fetchProducts} categories={categories} />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Поиск по названию, описанию, SKU, бренду..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Все категории" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все категории</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={brandFilter} onValueChange={setBrandFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Все бренды" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все бренды</SelectItem>
                {brands.map((brand) => (
                  <SelectItem key={brand} value={brand}>
                    {brand}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Все статусы" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все статусы</SelectItem>
                <SelectItem value="active">Активные</SelectItem>
                <SelectItem value="draft">Черновики</SelectItem>
                <SelectItem value="inactive">Неактивные</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Загрузка...</div>
          ) : products.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Изображение</TableHead>
                  <TableHead>Название</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Бренд</TableHead>
                  <TableHead>Категория</TableHead>
                  <TableHead>Цена</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead>Инструкции</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      {product.images.length > 0 ? (
                        <img
                          src={`${BACKEND_URL}${product.images.find(img => img.is_primary)?.url || product.images[0]?.url}`}
                          alt={product.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                          <Package className="h-6 w-6 text-gray-400" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-gray-500">{product.description}</p>
                      </div>
                    </TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>{product.brand || "—"}</TableCell>
                    <TableCell>{product.category_name || "Без категории"}</TableCell>
                    <TableCell>{product.price.toFixed(2)} ₽</TableCell>
                    <TableCell>
                      <Badge variant={product.status === "active" ? "default" : product.status === "draft" ? "secondary" : "destructive"}>
                        {product.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {product.instructions && product.instructions.length > 0 && (
                        <Badge variant="outline">
                          <FileText className="h-3 w-3 mr-1" />
                          {product.instructions.length}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <ProductFormDialog
                          product={product}
                          onSuccess={fetchProducts}
                          categories={categories}
                          trigger={
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteProduct(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <Package className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Нет продуктов</h3>
              <p className="mt-1 text-sm text-gray-500">Начните с создания первого продукта.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Product Form Dialog Component
const ProductFormDialog = ({ product, onSuccess, categories, trigger }) => {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    sku: "",
    brand: "",
    category_id: "",
    status: "active",
    attributes: {},
    characteristic_values: {}
  });
  const [loading, setLoading] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [instructionFiles, setInstructionFiles] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  useEffect(() => {
    if (product && open) {
      setFormData({
        name: product.name || "",
        description: product.description || "",
        price: product.price?.toString() || "",
        sku: product.sku || "",
        brand: product.brand || "",
        category_id: product.category_id || "",
        status: product.status || "active",
        attributes: product.attributes || {},
        characteristic_values: product.characteristic_values || {}
      });
      
      if (product.category_id) {
        const category = categories.find(cat => cat.id === product.category_id);
        setSelectedCategory(category);
      }
    } else if (!product && open) {
      setFormData({
        name: "",
        description: "",
        price: "",
        sku: "",
        brand: "",
        category_id: "",
        status: "active",
        attributes: {},
        characteristic_values: {}
      });
      setImageFiles([]);
      setInstructionFiles([]);
      setSelectedCategory(null);
    }
  }, [product, open, categories]);

  const handleCategoryChange = (categoryId) => {
    const actualCategoryId = categoryId === "none" ? "" : categoryId;
    setFormData(prev => ({ ...prev, category_id: actualCategoryId }));
    const category = categories.find(cat => cat.id === actualCategoryId);
    setSelectedCategory(category);
    
    // Reset characteristic values when category changes
    setFormData(prev => ({ ...prev, characteristic_values: {} }));
  };

  const handleCharacteristicChange = (characteristicId, value) => {
    setFormData(prev => ({
      ...prev,
      characteristic_values: {
        ...prev.characteristic_values,
        [characteristicId]: value
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const productData = {
        ...formData,
        price: parseFloat(formData.price)
      };

      let savedProduct;
      if (product) {
        // Update existing product
        const response = await axios.put(`${API}/products/${product.id}`, productData);
        savedProduct = response.data;
      } else {
        // Create new product
        const response = await axios.post(`${API}/products`, productData);
        savedProduct = response.data;
      }

      // Upload images if any
      for (const file of imageFiles) {
        const formDataUpload = new FormData();
        formDataUpload.append("file", file);

        const uploadResponse = await axios.post(`${API}/upload`, formDataUpload, {
          headers: { "Content-Type": "multipart/form-data" }
        });

        // Add image to product
        const imageFormData = new FormData();
        imageFormData.append("url", uploadResponse.data.url);
        imageFormData.append("alt_text", file.name);
        imageFormData.append("is_primary", imageFiles.indexOf(file) === 0 ? "true" : "false");

        await axios.post(`${API}/products/${savedProduct.id}/images`, imageFormData);
      }

      // Upload instructions if any
      for (const file of instructionFiles) {
        const formDataUpload = new FormData();
        formDataUpload.append("file", file);

        const uploadResponse = await axios.post(`${API}/upload/instruction`, formDataUpload, {
          headers: { "Content-Type": "multipart/form-data" }
        });

        // Add instruction to product
        const instructionFormData = new FormData();
        instructionFormData.append("url", uploadResponse.data.url);
        instructionFormData.append("filename", uploadResponse.data.filename);
        instructionFormData.append("file_size", uploadResponse.data.file_size);
        instructionFormData.append("mime_type", uploadResponse.data.mime_type);

        await axios.post(`${API}/products/${savedProduct.id}/instructions`, instructionFormData);
      }

      toast.success(product ? "Продукт обновлен" : "Продукт создан");
      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error("Error saving product:", error);
      toast.error("Ошибка сохранения продукта");
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImageFiles(files);
  };

  const handleInstructionChange = (e) => {
    const files = Array.from(e.target.files);
    setInstructionFiles(files);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Добавить продукт
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Редактировать продукт" : "Новый продукт"}</DialogTitle>
          <DialogDescription>
            {product ? "Изменить информацию о продукте" : "Добавить новый продукт в каталог"}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Название *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="sku">SKU *</Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description">Описание</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="price">Цена *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="brand">Бренд</Label>
              <Input
                id="brand"
                value={formData.brand}
                onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value }))}
              />
            </div>
            <div>
              <Label htmlFor="status">Статус</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Активный</SelectItem>
                  <SelectItem value="draft">Черновик</SelectItem>
                  <SelectItem value="inactive">Неактивный</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="category">Категория</Label>
            <Select
              value={formData.category_id || "none"}
              onValueChange={handleCategoryChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Выберите категорию" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Без категории</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Category characteristics */}
          {selectedCategory && selectedCategory.characteristics && selectedCategory.characteristics.length > 0 && (
            <div>
              <Label>Характеристики категории</Label>
              <div className="grid grid-cols-2 gap-4 mt-2">
                {selectedCategory.characteristics.map((characteristic) => (
                  <div key={characteristic.id}>
                    <Label>
                      {characteristic.name}
                      {characteristic.required && <span className="text-red-500"> *</span>}
                    </Label>
                    {characteristic.type === "text" && (
                      <Input
                        value={formData.characteristic_values[characteristic.id] || ""}
                        onChange={(e) => handleCharacteristicChange(characteristic.id, e.target.value)}
                        required={characteristic.required}
                      />
                    )}
                    {characteristic.type === "number" && (
                      <div className="flex space-x-2">
                        <Input
                          type="number"
                          value={formData.characteristic_values[characteristic.id] || ""}
                          onChange={(e) => handleCharacteristicChange(characteristic.id, e.target.value)}
                          required={characteristic.required}
                          className="flex-1"
                        />
                        {characteristic.unit && (
                          <span className="text-sm text-gray-500 self-center">{characteristic.unit}</span>
                        )}
                      </div>
                    )}
                    {characteristic.type === "select" && (
                      <Select
                        value={formData.characteristic_values[characteristic.id] || ""}
                        onValueChange={(value) => handleCharacteristicChange(characteristic.id, value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Выберите значение" />
                        </SelectTrigger>
                        <SelectContent>
                          {characteristic.options.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {characteristic.type === "boolean" && (
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={formData.characteristic_values[characteristic.id] || false}
                          onCheckedChange={(checked) => handleCharacteristicChange(characteristic.id, checked)}
                        />
                        <span>Да</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!product && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="images">Изображения</Label>
                <Input
                  id="images"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageChange}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Первое изображение будет установлено как основное
                </p>
              </div>
              <div>
                <Label htmlFor="instructions">Инструкции (PDF, DOC, DOCX, TXT)</Label>
                <Input
                  id="instructions"
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleInstructionChange}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Загрузите файлы инструкций для продукта
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Сохранение..." : (product ? "Обновить" : "Создать")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Categories Page Component  
const CategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
      toast.error("Ошибка загрузки категорий");
    } finally {
      setLoading(false);
    }
  };

  const deleteCategory = async (categoryId) => {
    if (!window.confirm("Вы уверены, что хотите удалить эту категорию?")) return;

    try {
      await axios.delete(`${API}/categories/${categoryId}`);
      toast.success("Категория удалена");
      fetchCategories();
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error("Ошибка удаления категории");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">Управление категориями</h2>
        <CategoryFormDialog onSuccess={fetchCategories} categories={categories} />
      </div>

      <Card>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Загрузка...</div>
          ) : categories.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Название</TableHead>
                  <TableHead>Описание</TableHead>
                  <TableHead>Характеристики</TableHead>
                  <TableHead>Дата создания</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium">{category.name}</TableCell>
                    <TableCell>{category.description}</TableCell>
                    <TableCell>
                      {category.characteristics && category.characteristics.length > 0 && (
                        <Badge variant="outline">
                          {category.characteristics.length} характеристик
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {new Date(category.created_at).toLocaleDateString('ru-RU')}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <CategoryFormDialog
                          category={category}
                          onSuccess={fetchCategories}
                          categories={categories}
                          trigger={
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          }
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => deleteCategory(category.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8">
              <Grid3x3 className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Нет категорий</h3>
              <p className="mt-1 text-sm text-gray-500">Начните с создания первой категории.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Category Form Dialog Component
const CategoryFormDialog = ({ category, onSuccess, categories, trigger }) => {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    parent_id: "",
    characteristics: []
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (category && open) {
      setFormData({
        name: category.name || "",
        description: category.description || "",
        parent_id: category.parent_id || "",
        characteristics: category.characteristics || []
      });
    } else if (!category && open) {
      setFormData({
        name: "",
        description: "",
        parent_id: "",
        characteristics: []
      });
    }
  }, [category, open]);

  const addCharacteristic = () => {
    const newCharacteristic = {
      id: Date.now().toString(),
      name: "",
      type: "text",
      required: false,
      options: [],
      unit: ""
    };
    setFormData(prev => ({
      ...prev,
      characteristics: [...prev.characteristics, newCharacteristic]
    }));
  };

  const updateCharacteristic = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      characteristics: prev.characteristics.map((char, i) => 
        i === index ? { ...char, [field]: value } : char
      )
    }));
  };

  const removeCharacteristic = (index) => {
    setFormData(prev => ({
      ...prev,
      characteristics: prev.characteristics.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (category) {
        await axios.put(`${API}/categories/${category.id}`, formData);
        toast.success("Категория обновлена");
      } else {
        await axios.post(`${API}/categories`, formData);
        toast.success("Категория создана");
      }
      
      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error("Error saving category:", error);
      toast.error("Ошибка сохранения категории");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Добавить категорию
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{category ? "Редактировать категорию" : "Новая категория"}</DialogTitle>
          <DialogDescription>
            {category ? "Изменить информацию о категории" : "Добавить новую категорию с характеристиками"}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Название *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="parent">Родительская категория</Label>
              <Select
                value={formData.parent_id}
                onValueChange={(value) => setFormData(prev => ({ ...prev, parent_id: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Выберите родительскую категорию" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Нет родительской категории</SelectItem>
                  {categories
                    .filter(cat => !category || cat.id !== category.id)
                    .map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="description">Описание</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>

          <div>
            <div className="flex justify-between items-center">
              <Label>Характеристики</Label>
              <Button type="button" variant="outline" onClick={addCharacteristic}>
                <Plus className="h-4 w-4 mr-2" />
                Добавить характеристику
              </Button>
            </div>
            
            <div className="space-y-4 mt-4">
              {formData.characteristics.map((characteristic, index) => (
                <Card key={characteristic.id || index}>
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-12 gap-4 items-end">
                      <div className="col-span-3">
                        <Label>Название</Label>
                        <Input
                          value={characteristic.name}
                          onChange={(e) => updateCharacteristic(index, 'name', e.target.value)}
                          placeholder="Название характеристики"
                        />
                      </div>
                      <div className="col-span-2">
                        <Label>Тип</Label>
                        <Select
                          value={characteristic.type}
                          onValueChange={(value) => updateCharacteristic(index, 'type', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Текст</SelectItem>
                            <SelectItem value="number">Число</SelectItem>
                            <SelectItem value="select">Выбор</SelectItem>
                            <SelectItem value="boolean">Да/Нет</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {characteristic.type === 'number' && (
                        <div className="col-span-2">
                          <Label>Единица</Label>
                          <Input
                            value={characteristic.unit || ''}
                            onChange={(e) => updateCharacteristic(index, 'unit', e.target.value)}
                            placeholder="кг, см, шт"
                          />
                        </div>
                      )}
                      {characteristic.type === 'select' && (
                        <div className="col-span-3">
                          <Label>Опции (через запятую)</Label>
                          <Input
                            value={(characteristic.options || []).join(', ')}
                            onChange={(e) => updateCharacteristic(index, 'options', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                            placeholder="Опция 1, Опция 2"
                          />
                        </div>
                      )}
                      <div className="col-span-1">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            checked={characteristic.required}
                            onCheckedChange={(checked) => updateCharacteristic(index, 'required', checked)}
                          />
                          <Label className="text-sm">Обязательная</Label>
                        </div>
                      </div>
                      <div className="col-span-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeCharacteristic(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Сохранение..." : (category ? "Обновить" : "Создать")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// XML Export Page Component
const XMLExportPage = () => {
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [exportConfig, setExportConfig] = useState({
    selectedBrands: [],
    selectedCategories: [],
    includeImages: true,
    includeCharacteristics: true,
    includeInstructions: true
  });
  const [exportUrl, setExportUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchBrands();
    generateExportUrl();
  }, [exportConfig]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const fetchBrands = async () => {
    try {
      const response = await axios.get(`${API}/brands`);
      setBrands(response.data);
    } catch (error) {
      console.error("Error fetching brands:", error);
    }
  };

  const generateExportUrl = () => {
    const params = new URLSearchParams();
    
    if (exportConfig.selectedBrands.length > 0) {
      params.append('brands', exportConfig.selectedBrands.join(','));
    }
    
    if (exportConfig.selectedCategories.length > 0) {
      params.append('category_ids', exportConfig.selectedCategories.join(','));
    }
    
    params.append('include_images', exportConfig.includeImages);
    params.append('include_characteristics', exportConfig.includeCharacteristics);
    params.append('include_instructions', exportConfig.includeInstructions);
    
    const url = `${API}/export/xml?${params.toString()}`;
    setExportUrl(url);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(exportUrl);
      setCopied(true);
      toast.success("Ссылка скопирована в буфер обмена");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Ошибка копирования ссылки");
    }
  };

  const downloadXML = () => {
    window.open(exportUrl, '_blank');
  };

  const handleBrandSelection = (brand, checked) => {
    setExportConfig(prev => ({
      ...prev,
      selectedBrands: checked 
        ? [...prev.selectedBrands, brand]
        : prev.selectedBrands.filter(b => b !== brand)
    }));
  };

  const handleCategorySelection = (categoryId, checked) => {
    setExportConfig(prev => ({
      ...prev,
      selectedCategories: checked 
        ? [...prev.selectedCategories, categoryId]
        : prev.selectedCategories.filter(c => c !== categoryId)
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-gray-900">XML Выгрузка</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Настройки выгрузки</CardTitle>
            <CardDescription>Выберите параметры для экспорта данных</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Brand Selection */}
            <div>
              <Label className="text-base font-medium">Бренды</Label>
              <div className="mt-2 space-y-2 max-h-48 overflow-y-auto border rounded-md p-3">
                {brands.length > 0 ? brands.map((brand) => (
                  <div key={brand} className="flex items-center space-x-2">
                    <Checkbox
                      id={`brand-${brand}`}
                      checked={exportConfig.selectedBrands.includes(brand)}
                      onCheckedChange={(checked) => handleBrandSelection(brand, checked)}
                    />
                    <Label htmlFor={`brand-${brand}`} className="text-sm">
                      {brand}
                    </Label>
                  </div>
                )) : (
                  <p className="text-sm text-gray-500">Бренды не найдены</p>
                )}
              </div>
            </div>

            {/* Category Selection */}
            <div>
              <Label className="text-base font-medium">Категории</Label>
              <div className="mt-2 space-y-2 max-h-48 overflow-y-auto border rounded-md p-3">
                {categories.length > 0 ? categories.map((category) => (
                  <div key={category.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`category-${category.id}`}
                      checked={exportConfig.selectedCategories.includes(category.id)}
                      onCheckedChange={(checked) => handleCategorySelection(category.id, checked)}
                    />
                    <Label htmlFor={`category-${category.id}`} className="text-sm">
                      {category.name}
                    </Label>
                  </div>
                )) : (
                  <p className="text-sm text-gray-500">Категории не найдены</p>
                )}
              </div>
            </div>

            <Separator />

            {/* Content Options */}
            <div>
              <Label className="text-base font-medium">Включить в выгрузку</Label>
              <div className="mt-2 space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-images"
                    checked={exportConfig.includeImages}
                    onCheckedChange={(checked) => setExportConfig(prev => ({ ...prev, includeImages: checked }))}
                  />
                  <Label htmlFor="include-images" className="text-sm">
                    Изображения товаров
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-characteristics"
                    checked={exportConfig.includeCharacteristics}
                    onCheckedChange={(checked) => setExportConfig(prev => ({ ...prev, includeCharacteristics: checked }))}
                  />
                  <Label htmlFor="include-characteristics" className="text-sm">
                    Характеристики категорий
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-instructions"
                    checked={exportConfig.includeInstructions}
                    onCheckedChange={(checked) => setExportConfig(prev => ({ ...prev, includeInstructions: checked }))}
                  />
                  <Label htmlFor="include-instructions" className="text-sm">
                    Инструкции товаров
                  </Label>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Постоянная ссылка на XML</CardTitle>
            <CardDescription>Ссылка обновляется автоматически при изменении настроек</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-gray-50 p-3 rounded-md border">
              <p className="text-sm font-mono break-all">{exportUrl}</p>
            </div>
            
            <div className="flex space-x-2">
              <Button onClick={copyToClipboard} variant="outline" className="flex-1">
                {copied ? <CheckCircle className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? "Скопировано!" : "Скопировать ссылку"}
              </Button>
              <Button onClick={downloadXML} className="flex-1">
                <Download className="mr-2 h-4 w-4" />
                Скачать XML
              </Button>
            </div>

            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Как использовать:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Ссылка всегда возвращает актуальные данные</li>
                <li>• Можно использовать для автоматической синхронизации</li>
                <li>• XML включает только активные товары</li>
                <li>• Структура XML совместима с большинством систем</li>
              </ul>
            </div>

            <div className="mt-4 p-4 bg-gray-50 border rounded-md">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Пример XML структуры:</h4>
              <pre className="text-xs text-gray-600 whitespace-pre-wrap">
{`<products generated="2025-01-08T06:20:41" total="1">
  <product id="uuid">
    <name>iPhone 15</name>
    <description>Смартфон Apple</description>
    <price>89990</price>
    <sku>IPHONE15-128</sku>
    <brand>Apple</brand>
    <status>active</status>
    <category id="uuid">Электроника</category>
    <images>
      <image id="uuid" primary="true" alt="">
        /uploads/image.jpg
      </image>
    </images>
    <instructions>
      <instruction id="uuid" filename="manual.pdf">
        /uploads/instructions/manual.pdf
      </instruction>
    </instructions>
    <characteristics>
      <characteristic id="uuid">128GB</characteristic>
    </characteristics>
  </product>
</products>`}
              </pre>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Sales Page Component
const SalesPage = () => {
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState("month");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [series, setSeries] = useState([]);
  const [brands, setBrands] = useState([]);
  const [topItems, setTopItems] = useState([]);
  const [recommendations, setRecommendations] = useState([]);

  useEffect(() => {
    fetchAll();
  }, [period, dateFrom, dateTo]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      const [aggRes, brandRes, topRes, recRes] = await Promise.all([
        axios.get(`${API}/sales/aggregate`, { params: { ...params, group_by: period } }),
        axios.get(`${API}/sales/brands`, { params }),
        axios.get(`${API}/sales/top-items`, { params: { ...params, limit: 10 } }),
        axios.get(`${API}/sales/recommendations`),
      ]);
      setSeries(aggRes.data || []);
      setBrands(brandRes.data || []);
      setTopItems(topRes.data || []);
      setRecommendations(recRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Lazy import to avoid top-level import churn
  const { Line, Pie, Bar } = require("react-chartjs-2");
  const { Chart, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, BarElement, Tooltip, Legend, TimeScale } = require("chart.js");
  Chart.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, BarElement, Tooltip, Legend, TimeScale);

  const lineData = {
    labels: series.map((p) => p.period),
    datasets: [
      {
        label: "Выручка",
        data: series.map((p) => p.total_sales),
        borderColor: "#4f46e5",
        backgroundColor: "rgba(79,70,229,0.2)",
      },
      {
        label: "Кол-во",
        data: series.map((p) => p.total_qty),
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.2)",
        yAxisID: "y1",
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    interaction: { mode: "index", intersect: false },
    stacked: false,
    scales: {
      y: { type: "linear", position: "left" },
      y1: { type: "linear", position: "right", grid: { drawOnChartArea: false } },
    },
  };

  const pieData = {
    labels: brands.map((b) => b.brand || "—"),
    datasets: [
      {
        label: "Выручка по брендам",
        data: brands.map((b) => b.total_sales),
        backgroundColor: [
          "#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#84cc16",
        ],
      },
    ],
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Аналитика продаж</CardTitle>
          <CardDescription>Агрегации по времени, брендам и топ-товарам</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="col-span-1">
              <Label>Период</Label>
              <select className="w-full border rounded p-2" value={period} onChange={(e) => setPeriod(e.target.value)}>
                <option value="day">День</option>
                <option value="week">Неделя</option>
                <option value="month">Месяц</option>
              </select>
            </div>
            <div>
              <Label>Дата с</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>
            <div>
              <Label>Дата по</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
            <div className="flex items-end">
              <Button onClick={fetchAll} disabled={loading}>{loading ? "Обновление..." : "Обновить"}</Button>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-4 bg-white rounded border">
              <Line data={lineData} options={lineOptions} height={120} />
            </div>
            <div className="p-4 bg-white rounded border">
              <Pie data={pieData} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Топ товары</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Товар</TableHead>
                  <TableHead>Бренд</TableHead>
                  <TableHead className="text-right">Выручка</TableHead>
                  <TableHead className="text-right">Кол-во</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topItems.map((t, i) => (
                  <TableRow key={`${t.item_name}-${i}`}>
                    <TableCell>{t.item_name}</TableCell>
                    <TableCell>{t.brand || "—"}</TableCell>
                    <TableCell className="text-right">{Number(t.total_sales).toLocaleString()}</TableCell>
                    <TableCell className="text-right">{Number(t.total_qty).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Рекомендации</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {recommendations.map((r, i) => (
                <li key={i} className="p-3 border rounded">
                  <div className="font-medium">{r.item_name} {r.brand ? `(${r.brand})` : ""}</div>
                  <div className="text-sm text-gray-600">{r.recommendation} — {r.reason}</div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default App;