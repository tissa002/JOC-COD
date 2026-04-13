import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Package, 
  Layers, 
  AlertTriangle,
  CheckCircle2,
  Tag
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import { useProducts } from '../hooks/useProducts';
import { Product } from '../types';

// Modular Components
import ProductCard from '../components/products/ProductCard';
import ProductModal from '../components/products/ProductModal';

const Products: React.FC = () => {
  const {
    products,
    filteredProducts,
    isRtl,
    searchTerm,
    setSearchTerm,
    categoryFilter,
    setCategoryFilter,
    isModalOpen,
    setIsModalOpen,
    editingProduct,
    setEditingProduct,
    isRepairing,
    addProduct,
    updateProduct,
    deleteProduct
  } = useProducts();

  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    code: '',
    cost: 0,
    sellingPrice: 0,
    wholesalePrice: 0,
    stock: 0,
    lowStockThreshold: 5,
    category: '',
    imageUrl: '',
    active: true
  });

  useEffect(() => {
    if (editingProduct) {
      setFormData(editingProduct);
    } else {
      setFormData({
        name: '',
        code: '',
        cost: 0,
        sellingPrice: 0,
        wholesalePrice: 0,
        stock: 0,
        lowStockThreshold: 5,
        category: '',
        imageUrl: '',
        active: true
      });
    }
  }, [editingProduct]);

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(isRtl ? 'حجم الصورة كبير جداً. يرجى اختيار صورة أصغر من 5 ميجابايت.' : 'Image size is too large. Please choose an image smaller than 5MB.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 600;
          const MAX_HEIGHT = 600;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.6);
          
          if (compressedBase64.length > 700000) {
            const superCompressed = canvas.toDataURL('image/jpeg', 0.4);
            setFormData(prev => ({ ...prev, imageUrl: superCompressed }));
          } else {
            setFormData(prev => ({ ...prev, imageUrl: compressedBase64 }));
          }
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }, [isRtl]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const productData = {
      ...formData,
      id: editingProduct?.id || crypto.randomUUID(),
      updatedAt: new Date().toISOString()
    } as Product;

    if (editingProduct) {
      await updateProduct(editingProduct.id, productData);
      toast.success(isRtl ? 'تم تحديث المنتج بنجاح' : 'Product updated successfully');
    } else {
      await addProduct(productData);
      toast.success(isRtl ? 'تم إضافة المنتج بنجاح' : 'Product added successfully');
    }
    setIsModalOpen(false);
    setEditingProduct(null);
  }, [formData, editingProduct, updateProduct, addProduct, isRtl, setIsModalOpen, setEditingProduct]);

  const handleEdit = useCallback((p: Product) => {
    setEditingProduct(p);
    setIsModalOpen(true);
  }, [setEditingProduct, setIsModalOpen]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {isRepairing && (
        <div className="fixed top-4 right-4 z-[100] bg-primary text-white px-6 py-3 rounded-2xl shadow-vibrant flex items-center gap-3 animate-bounce">
          <Package className="w-5 h-5 animate-spin" />
          <span className="text-sm font-black">{isRtl ? 'جاري إصلاح الصور الكبيرة...' : 'Repairing large images...'}</span>
        </div>
      )}
      
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-primary to-secondary p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <Package className="w-8 h-8 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'إدارة المنتجات' : 'Products Management'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              {isRtl ? 'إدارة المخزون والأسعار لمنتجاتك' : 'Manage inventory and pricing for your products'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}
          className="btn-primary py-4 px-8 text-sm shadow-vibrant"
        >
          <Plus className="w-5 h-5" />
          <span>{isRtl ? 'منتج جديد' : 'New Product'}</span>
        </button>
      </div>

      {/* Search & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-2 app-card border-none shadow-soft flex flex-col md:flex-row items-center gap-4 p-4">
          <div className="relative flex-1 group w-full">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
            </div>
            <input 
              type="text" 
              placeholder={isRtl ? 'بحث باسم المنتج أو SKU...' : 'Search by product name or SKU...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-14 py-4 rounded-[1.5rem] bg-slate-50 dark:bg-slate-800/50 border-transparent focus:bg-white dark:focus:bg-slate-800"
            />
          </div>
          <div className="relative w-full md:w-48">
            <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-field pl-11 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border-transparent text-xs font-bold appearance-none w-full"
            >
              <option value="all">{isRtl ? 'كل الفئات' : 'All Categories'}</option>
              {Array.from(new Set(products.map(p => p.category).filter(Boolean))).sort().map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="app-card border-none shadow-soft flex items-center gap-4 group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-16 h-16 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-all"></div>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'نشط' : 'Active'}</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">{products.filter(p => p.active).length}</p>
          </div>
        </div>
        <div className="app-card border-none shadow-soft flex items-center gap-4 group relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-16 h-16 bg-rose-500/5 rounded-full blur-xl group-hover:bg-rose-500/10 transition-all"></div>
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br from-rose-400 to-pink-600 text-white shadow-lg shadow-rose-500/30 group-hover:scale-110 transition-transform">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'نقص المخزون' : 'Low Stock'}</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">{products.filter(p => p.stock <= (p.lowStockThreshold || 5)).length}</p>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {filteredProducts.map((product) => (
          <ProductCard 
            key={product.id}
            product={product}
            onEdit={handleEdit}
            onDelete={deleteProduct}
            isRtl={isRtl}
          />
        ))}
      </div>

      {/* Empty State */}
      {filteredProducts.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-6">
            <Package className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
            {isRtl ? 'لا توجد منتجات' : 'No Products Found'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium max-w-xs mx-auto">
            {isRtl ? 'ابدأ بإضافة منتجاتك وتحديد أسعارها ومخزونها.' : 'Start by adding your products, setting their prices and inventory.'}
          </p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-8 px-8 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20"
          >
            {isRtl ? 'إضافة منتج جديد' : 'Add New Product'}
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      <ProductModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingProduct={editingProduct}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        onImageUpload={handleImageUpload}
        isRtl={isRtl}
      />
    </div>
  );
};

export default Products;
