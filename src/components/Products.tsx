import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Package, 
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Upload,
  Loader2,
  Filter,
  TrendingUp,
  DollarSign,
  ArrowUpDown,
  Truck,
  LayoutDashboard,
  ArrowLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { toast } from 'sonner';
import { db, storage, auth } from '../firebase';
import { Product, ProductVariant } from '../types';
import { cn } from '../lib/utils';

export default function Products({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'low-stock'>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(productsData);
    });
    return () => unsubscribe();
  }, [auth.currentUser]);

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = 
      statusFilter === 'all' || 
      (statusFilter === 'active' && p.active) ||
      (statusFilter === 'inactive' && !p.active) ||
      (statusFilter === 'low-stock' && p.stock <= p.lowStockThreshold);
    return matchesSearch && matchesStatus;
  });

  const stats = useMemo(() => {
    return {
      total: products.length,
      active: products.filter(p => p.active).length,
      lowStock: products.filter(p => p.stock <= p.lowStockThreshold).length,
      totalValue: products.reduce((acc, p) => acc + (p.stock * p.wholesalePrice), 0)
    };
  }, [products]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsUploading(true);
    const formData = new FormData(e.currentTarget);
    const file = fileInputRef.current?.files?.[0];
    
    let imageUrl = editingProduct?.image || '';

    try {
      if (file) {
        const storageRef = ref(storage, `products/${Date.now()}_${file.name}`);
        
        // Add a timeout to image upload to prevent hanging
        const uploadPromise = uploadBytes(storageRef, file);
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Upload timeout')), 15000)
        );

        const snapshot = await Promise.race([uploadPromise, timeoutPromise]) as any;
        imageUrl = await getDownloadURL(snapshot.ref);
      }

      const productData = {
        name: formData.get('name') as string,
        code: formData.get('code') as string || '',
        category: formData.get('category') as string || '',
        wholesalePrice: parseFloat(formData.get('wholesalePrice') as string) || 0,
        sellingPrice: parseFloat(formData.get('sellingPrice') as string) || 0,
        cost: parseFloat(formData.get('cost') as string) || 0,
        packagingCost: parseFloat(formData.get('packagingCost') as string) || 0,
        stock: parseInt(formData.get('stock') as string) || 0,
        lowStockThreshold: parseInt(formData.get('lowStockThreshold') as string) || 5,
        active: true,
        image: imageUrl,
        variants: variants,
        updatedAt: serverTimestamp()
      };

      if (editingProduct) {
        await updateDoc(doc(db, 'products', editingProduct.id), productData);
        toast.success(isRtl ? 'تم تحديث المنتج بنجاح' : 'Product updated successfully');
      } else {
        await addDoc(collection(db, 'products'), { ...productData, createdAt: serverTimestamp() });
        toast.success(isRtl ? 'تم إضافة المنتج بنجاح' : 'Product added successfully');
      }
      
      setIsModalOpen(false);
      setEditingProduct(null);
      setImagePreview(null);
    } catch (error: any) {
      console.error("Error saving product:", error);
      const errorMessage = error.message === 'Upload timeout' 
        ? (isRtl ? 'فشل رفع الصورة (انتهت المهلة)' : 'Image upload failed (timeout)')
        : (isRtl ? 'حدث خطأ أثناء حفظ المنتج' : 'Error saving product');
      toast.error(errorMessage);
    } finally {
      setIsUploading(false);
    }
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setImagePreview(product.image || null);
    setVariants(product.variants || []);
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setImagePreview(null);
    setVariants([]);
    setIsModalOpen(true);
  };

  const handleDelete = async (product: Product) => {
    if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذا المنتج؟' : 'Are you sure you want to delete this product?')) {
      try {
        await deleteDoc(doc(db, 'products', product.id));
        toast.success(isRtl ? 'تم حذف المنتج بنجاح' : 'Product deleted successfully');
      } catch (error) {
        console.error("Error deleting product:", error);
        toast.error(isRtl ? 'حدث خطأ أثناء حذف المنتج' : 'Error deleting product');
      }
    }
  };

  const handleReorder = async (product: Product) => {
    setEditingProduct(product);
    setIsStockModalOpen(true);
  };

  const handleStockUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsUploading(true);
    const formData = new FormData(e.currentTarget);
    const additionalStock = parseInt(formData.get('additionalStock') as string) || 0;
    const variantId = formData.get('variantId') as string;
    const productId = formData.get('productId') as string || editingProduct?.id;

    if (!productId) {
      toast.error(isRtl ? 'يرجى اختيار منتج' : 'Please select a product');
      setIsUploading(false);
      return;
    }

    const productToUpdate = products.find(p => p.id === productId);
    if (!productToUpdate) {
      toast.error(isRtl ? 'المنتج غير موجود' : 'Product not found');
      setIsUploading(false);
      return;
    }

    try {
      let updatedStock = productToUpdate.stock + additionalStock;
      let updatedVariants = [...(productToUpdate.variants || [])];

      if (variantId) {
        updatedVariants = updatedVariants.map(v => 
          v.id === variantId ? { ...v, stock: v.stock + additionalStock } : v
        );
      }

      await updateDoc(doc(db, 'products', productId), {
        stock: updatedStock,
        variants: updatedVariants,
        updatedAt: serverTimestamp()
      });

      toast.success(isRtl ? 'تم تحديث المخزون بنجاح' : 'Stock updated successfully');
      setIsStockModalOpen(false);
      setEditingProduct(null);
    } catch (error) {
      console.error("Error updating stock:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء تحديث المخزون' : 'Error updating stock');
    } finally {
      setIsUploading(false);
    }
  };

  const addVariant = () => {
    setVariants([...variants, { id: Date.now().toString(), name: '', stock: 0 }]);
  };

  const removeVariant = (id: string) => {
    setVariants(variants.filter(v => v.id !== id));
  };

  const updateVariant = (id: string, field: keyof ProductVariant, value: any) => {
    setVariants(variants.map(v => v.id === id ? { ...v, [field]: value } : v));
  };

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <button 
            onClick={() => navigate('/')}
            className={cn("flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 mb-2 transition-colors", isRtl ? "flex-row-reverse" : "")}
          >
            {isRtl ? <ArrowLeft className="w-3 h-3 rotate-180" /> : <ArrowLeft className="w-3 h-3" />}
            {isRtl ? 'العودة للرئيسية' : 'Back to Dashboard'}
          </button>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            {isRtl ? 'المنتجات والمخزون' : 'Products & Stock'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {isRtl ? 'إدارة منتجاتك ومراقبة مستويات المخزون.' : 'Manage your products and monitor stock levels.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button 
            onClick={() => {
              setEditingProduct(null);
              setIsStockModalOpen(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
          >
            <Plus className="w-5 h-5" />
            {isRtl ? 'إضافة مخزون' : 'Add Stock'}
          </button>
          <button 
            onClick={openAddModal}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-5 h-5" />
            {isRtl ? 'إضافة منتج جديد' : 'Add New Product'}
          </button>
        </div>
      </div>

      {/* Low Stock Alerts */}
      {products.some(p => p.stock <= 5) && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-900/30 rounded-2xl p-4 flex items-start gap-4"
        >
          <div className="p-2 bg-rose-500 rounded-xl shrink-0">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-black text-rose-900 dark:text-rose-400 uppercase tracking-widest">
              {isRtl ? 'تنبيه مخزون حرج' : 'Critical Stock Alert'}
            </h4>
            <p className="text-xs text-rose-700 dark:text-rose-500 font-bold mt-1">
              {isRtl 
                ? `هناك ${products.filter(p => p.stock <= 5).length} منتجات وصل مخزونها إلى 5 أو أقل. يرجى إعادة التزويد قريباً.` 
                : `There are ${products.filter(p => p.stock <= 5).length} products with stock at 5 or less. Please restock soon.`}
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              {products.filter(p => p.stock <= 5).slice(0, 5).map(p => (
                <div key={p.id} className="px-2 py-1 bg-white dark:bg-slate-900 rounded-lg border border-rose-200 dark:border-rose-900/20 text-[10px] font-black text-rose-600 flex items-center gap-2">
                  {p.name} ({p.stock})
                </div>
              ))}
              {products.filter(p => p.stock <= 5).length > 5 && (
                <span className="text-[10px] font-bold text-rose-400 self-center">+{products.filter(p => p.stock <= 5).length - 5} {isRtl ? 'أكثر' : 'more'}</span>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-xl">
            <Package className="w-6 h-6 text-blue-500" />
          </div>
          <div className={isRtl ? "text-right" : ""}>
            <p className="text-xs font-bold text-slate-500 uppercase">{isRtl ? 'إجمالي المنتجات' : 'Total Products'}</p>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">{stats.total}</h3>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-xl">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
          </div>
          <div className={isRtl ? "text-right" : ""}>
            <p className="text-xs font-bold text-slate-500 uppercase">{isRtl ? 'المنتجات النشطة' : 'Active Products'}</p>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">{stats.active}</h3>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-500/10 rounded-xl">
            <AlertTriangle className="w-6 h-6 text-rose-500" />
          </div>
          <div className={isRtl ? "text-right" : ""}>
            <p className="text-xs font-bold text-slate-500 uppercase">{isRtl ? 'مخزون منخفض' : 'Low Stock'}</p>
            <h3 className="text-xl font-black text-rose-500">{stats.lowStock}</h3>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-500/10 rounded-xl">
            <TrendingUp className="w-6 h-6 text-amber-500" />
          </div>
          <div className={isRtl ? "text-right" : ""}>
            <p className="text-xs font-bold text-slate-500 uppercase">{isRtl ? 'قيمة المخزون' : 'Inventory Value'}</p>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">{stats.totalValue.toLocaleString()} MAD</h3>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className={cn("p-4 border-b dark:border-slate-800 flex flex-col md:flex-row md:items-center gap-4 bg-slate-50/50 dark:bg-slate-800/50", isRtl ? "md:flex-row-reverse" : "")}>
          <div className="relative flex-1 max-w-md">
            <Search className={cn("absolute inset-y-0 flex items-center px-3 pointer-events-none text-slate-400 w-4 h-4", isRtl ? "right-0" : "left-0")} />
            <input 
              type="text" 
              placeholder={isRtl ? 'البحث عن منتج...' : 'Search products...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                "w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 text-sm focus:ring-2 focus:ring-blue-500 transition-all",
                isRtl ? "pr-10 text-right" : "pl-10"
              )}
            />
          </div>
          <div className={cn("flex bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm", isRtl ? "flex-row-reverse" : "")}>
            {(['all', 'active', 'inactive', 'low-stock'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                  statusFilter === f 
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
              >
                {f === 'all' ? (isRtl ? 'الكل' : 'All') :
                 f === 'active' ? (isRtl ? 'نشط' : 'Active') :
                 f === 'inactive' ? (isRtl ? 'غير نشط' : 'Inactive') :
                 (isRtl ? 'مخزون منخفض' : 'Low Stock')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
          <AnimatePresence mode="popLayout">
            {filteredProducts.map((product) => (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                key={product.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden group hover:shadow-xl transition-all"
              >
                <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-slate-800">
                  {product.image && product.image !== "" ? (
                    <img 
                      src={product.image} 
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-12 h-12 text-slate-300" />
                    </div>
                  )}

                  {/* Quick Actions Overlay */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-3 backdrop-blur-[2px] z-10">
                    <button 
                      onClick={() => {
                        setEditingProduct(product);
                        setIsStockModalOpen(true);
                      }}
                      className="p-3 bg-white text-emerald-600 rounded-xl shadow-xl hover:scale-110 transition-transform active:scale-95"
                      title={isRtl ? 'إضافة مخزون' : 'Add Stock'}
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => openEditModal(product)}
                      className="p-3 bg-white text-blue-600 rounded-xl shadow-xl hover:scale-110 transition-transform active:scale-95"
                      title={isRtl ? 'تعديل' : 'Edit'}
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => handleDelete(product)}
                      className="p-3 bg-white text-rose-600 rounded-xl shadow-xl hover:scale-110 transition-transform active:scale-95"
                      title={isRtl ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className={cn("absolute top-3 z-20", isRtl ? "left-3" : "right-3")}>
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase shadow-lg",
                      product.active ? "bg-emerald-500 text-white" : "bg-slate-500 text-white"
                    )}>
                      {product.active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'غير نشط' : 'Inactive')}
                    </span>
                  </div>
                  {product.stock <= product.lowStockThreshold && (
                    <div className={cn("absolute bottom-3 z-20 flex items-center gap-2", isRtl ? "right-3 flex-row-reverse" : "left-3")}>
                      <span className="flex items-center gap-1 px-2 py-1 bg-rose-500 text-white rounded-lg text-[10px] font-bold animate-pulse shadow-lg">
                        <AlertTriangle className="w-3 h-3" />
                        {isRtl ? 'مخزون منخفض' : 'Low Stock'}
                      </span>
                      <button 
                        onClick={() => handleReorder(product)}
                        className="p-1.5 bg-white text-rose-600 rounded-lg shadow-lg hover:bg-rose-50 transition-all hover:scale-110 active:scale-95"
                        title={isRtl ? 'إعادة طلب' : 'Reorder'}
                      >
                        <Truck className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
                
                <div className="p-5 space-y-4">
                  <div className={isRtl ? "text-right" : ""}>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-1">{product.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">{product.id}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className={cn("p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl", isRtl ? "text-right" : "")}>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">{isRtl ? 'سعر البيع' : 'Selling Price'}</p>
                      <p className="text-sm font-black text-blue-600">{product.sellingPrice} MAD</p>
                    </div>
                    <div className={cn("p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl relative group/stock", isRtl ? "text-right" : "")}>
                      <p className="text-[10px] font-bold text-slate-500 uppercase">{isRtl ? 'المخزون' : 'Stock'}</p>
                      <div className="flex items-center justify-between">
                        <p className={cn("text-sm font-black", product.stock <= 5 ? "text-rose-500" : product.stock <= product.lowStockThreshold ? "text-amber-500" : "text-slate-900 dark:text-white")}>
                          {product.stock}
                        </p>
                        <button 
                          onClick={() => {
                            setEditingProduct(product);
                            setIsStockModalOpen(true);
                          }}
                          className="p-1 bg-blue-500 text-white rounded-md opacity-0 group-hover/stock:opacity-100 transition-opacity"
                          title={isRtl ? 'إضافة مخزون' : 'Add Stock'}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      {product.stock <= 5 && (
                        <div className="absolute -top-1 -right-1">
                          <span className="flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t dark:border-slate-800">
                    <div className={cn("flex items-center gap-1 text-xs font-bold", isRtl ? "flex-row-reverse" : "")}>
                      <TrendingUp className="w-3 h-3 text-emerald-500" />
                      <span className="text-slate-400">+{Math.floor(Math.random() * 20)}% {isRtl ? 'نمو' : 'Growth'}</span>
                    </div>
                    <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                      <button 
                        onClick={() => {
                          setEditingProduct(product);
                          setIsStockModalOpen(true);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-[10px] font-black uppercase hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all active:scale-95"
                      >
                        <Plus className="w-3 h-3" />
                        {isRtl ? 'إضافة مخزون' : 'Add Stock'}
                      </button>
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{isRtl ? 'متاح' : 'Available'}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {isStockModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isUploading && setIsStockModalOpen(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border dark:border-slate-800"
            >
              <div className={cn("p-6 border-b dark:border-slate-800 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {isRtl ? 'إضافة مخزون جديد' : 'Add New Stock'}
                </h3>
                <button onClick={() => setIsStockModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600" disabled={isUploading}>
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
              <form onSubmit={handleStockUpdate} className="p-6 space-y-4">
                {!editingProduct ? (
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'اختر المنتج' : 'Select Product'}
                    </label>
                    <select 
                      name="productId"
                      required
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    >
                      <option value="">{isRtl ? 'اختر منتجاً...' : 'Select a product...'}</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({isRtl ? 'المخزون:' : 'Stock:'} {p.stock})</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className={cn("p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white dark:bg-slate-800">
                      <img src={editingProduct.image} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className={isRtl ? "text-right" : ""}>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{editingProduct.name}</p>
                      <p className="text-xs text-slate-500">{isRtl ? 'المخزون الحالي:' : 'Current Stock:'} {editingProduct.stock}</p>
                    </div>
                  </div>
                )}

                {editingProduct?.variants && editingProduct.variants.length > 0 && (
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'اختر المتغير' : 'Select Variant'}
                    </label>
                    <select 
                      name="variantId"
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    >
                      <option value="">{isRtl ? 'المنتج الأساسي' : 'Base Product'}</option>
                      {editingProduct.variants.map(v => (
                        <option key={v.id} value={v.id}>{v.name} ({isRtl ? 'المخزون:' : 'Stock:'} {v.stock})</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'الكمية المضافة' : 'Additional Quantity'}
                    </label>
                    <input 
                      name="additionalStock" 
                      type="number"
                      required
                      min="1"
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'سبب الإضافة' : 'Reason'}
                    </label>
                    <select 
                      name="reason"
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    >
                      <option value="shipment">{isRtl ? 'شحنة جديدة' : 'New Shipment'}</option>
                      <option value="return">{isRtl ? 'مرتجع' : 'Return'}</option>
                      <option value="correction">{isRtl ? 'تصحيح' : 'Correction'}</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    disabled={isUploading}
                    className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-3 active:scale-95"
                  >
                    {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                    {isRtl ? 'تحديث المخزون' : 'Update Stock'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isUploading && setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border dark:border-slate-800 max-h-[90vh] overflow-y-auto"
            >
              <div className={cn("p-6 border-b dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
                  >
                    <ArrowUpDown className={cn("w-5 h-5 rotate-90", isRtl ? "" : "rotate-[-90deg]")} />
                  </button>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    {editingProduct ? (isRtl ? 'تعديل منتج' : 'Edit Product') : (isRtl ? 'إضافة منتج جديد' : 'Add New Product')}
                  </h3>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600" disabled={isUploading}>
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
              <form 
                key={editingProduct ? `edit-${editingProduct.id}` : 'new-product'}
                onSubmit={handleSubmit} 
                className="p-6 space-y-4"
              >
                <div className="flex flex-col items-center gap-4 mb-4">
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 transition-all overflow-hidden relative group"
                  >
                    {imagePreview && imagePreview !== "" ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-slate-400" />
                        <span className="text-[10px] text-slate-500 mt-1">{isRtl ? 'رفع صورة' : 'Upload Image'}</span>
                      </>
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Upload className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageChange} 
                    className="hidden" 
                    accept="image/*"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'اسم المنتج' : 'Product Name'}
                    </label>
                    <input 
                      name="name" 
                      defaultValue={editingProduct?.name}
                      required
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'كود المنتج' : 'Product Code'}
                    </label>
                    <input 
                      name="code" 
                      defaultValue={editingProduct?.code}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'الفئة' : 'Category'}
                  </label>
                  <input 
                    name="category" 
                    defaultValue={editingProduct?.category}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'سعر الشراء' : 'Wholesale Price'}
                    </label>
                    <input 
                      name="wholesalePrice" 
                      type="number"
                      step="0.01"
                      defaultValue={editingProduct?.wholesalePrice}
                      required
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'التكلفة' : 'Cost'}
                    </label>
                    <input 
                      name="cost" 
                      type="number"
                      step="0.01"
                      defaultValue={editingProduct?.cost}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'سعر البيع' : 'Selling Price'}
                    </label>
                    <input 
                      name="sellingPrice" 
                      type="number"
                      step="0.01"
                      defaultValue={editingProduct?.sellingPrice}
                      required
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'المخزون الحالي' : 'Current Stock'}
                    </label>
                    <input 
                      name="stock" 
                      type="number"
                      defaultValue={editingProduct?.stock}
                      required
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'تنبيه نقص المخزون' : 'Low Stock Alert'}
                    </label>
                    <input 
                      name="lowStockThreshold" 
                      type="number"
                      defaultValue={editingProduct?.lowStockThreshold}
                      required
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'تكلفة التغليف' : 'Packaging Cost'}
                  </label>
                  <input 
                    name="packagingCost" 
                    type="number"
                    step="0.01"
                    defaultValue={editingProduct?.packagingCost || 0}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>

                {/* Variants Section */}
                <div className="space-y-4 pt-4 border-t dark:border-slate-800">
                  <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {isRtl ? 'خيارات المنتج (المقاس، اللون...)' : 'Product Variants (Size, Color...)'}
                    </h4>
                    <button 
                      type="button"
                      onClick={addVariant}
                      className="p-1.5 bg-blue-500/10 text-blue-600 rounded-lg hover:bg-blue-500/20 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    {variants.map((variant) => (
                      <div key={variant.id} className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                        <input 
                          type="text"
                          placeholder={isRtl ? 'الاسم (مثلاً: أحمر، XL)' : 'Name (e.g. Red, XL)'}
                          value={variant.name}
                          onChange={(e) => updateVariant(variant.id, 'name', e.target.value)}
                          className={cn(
                            "flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-3 text-xs focus:ring-2 focus:ring-blue-500 outline-none",
                            isRtl ? "text-right" : ""
                          )}
                        />
                        <input 
                          type="number"
                          placeholder={isRtl ? 'المخزون' : 'Stock'}
                          value={variant.stock}
                          onChange={(e) => updateVariant(variant.id, 'stock', parseInt(e.target.value) || 0)}
                          className={cn(
                            "w-24 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-3 text-xs focus:ring-2 focus:ring-blue-500 outline-none",
                            isRtl ? "text-right" : ""
                          )}
                        />
                        <button 
                          type="button"
                          onClick={() => removeVariant(variant.id)}
                          className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {variants.length === 0 && (
                      <p className={cn("text-[10px] text-slate-400 italic", isRtl ? "text-right" : "")}>
                        {isRtl ? 'لا توجد خيارات مضافة لهذا المنتج.' : 'No variants added for this product.'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    disabled={isUploading}
                    className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {isRtl ? 'جاري الحفظ...' : 'Saving...'}
                      </>
                    ) : (
                      isRtl ? 'حفظ المنتج' : 'Save Product'
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
