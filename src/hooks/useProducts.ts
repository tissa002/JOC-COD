import { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useOffline } from './useOffline';
import { Product } from '../types';

export const useProducts = () => {
  const { products, settings, addProduct, updateProduct, deleteProduct } = useOffline();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isRepairing, setIsRepairing] = useState(false);

  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  useEffect(() => {
    if (location.state?.openModal) {
      setIsModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const name = product.name || '';
      const code = product.code || '';
      const matchesSearch = name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           code.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, categoryFilter]);

  const compressBase64 = (base64: string): Promise<string> => {
    return new Promise((resolve, reject) => {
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
        
        const compressed = canvas.toDataURL('image/jpeg', 0.5);
        resolve(compressed);
      };
      img.onerror = reject;
      img.src = base64;
    });
  };

  // Auto-repair large images
  useEffect(() => {
    const repairLargeImages = async () => {
      const largeProducts = products.filter(p => p.imageUrl && p.imageUrl.length > 1000000);
      if (largeProducts.length > 0 && !isRepairing) {
        setIsRepairing(true);
        for (const product of largeProducts) {
          try {
            const compressed = await compressBase64(product.imageUrl!);
            await updateProduct(product.id, { ...product, imageUrl: compressed });
          } catch (err) {
            console.error('Failed to repair product image:', product.id, err);
          }
        }
        setIsRepairing(false);
      }
    };
    repairLargeImages();
  }, [products, updateProduct, isRepairing]);

  return {
    products,
    filteredProducts,
    settings: storeSettings,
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
    deleteProduct,
    compressBase64
  };
};
