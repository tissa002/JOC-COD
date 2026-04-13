export interface ProfitInputs {
  totalOrders: number;
  deliveredCount: number;
  returnedCount: number;
  refusedCount: number;
  sellPrice: number;
  buyPrice: number;
  packagingCost: number;
  confirmationCost: number;
  shippingCost: number;
  returnCost: number;
  refusedCost: number;
  adSpend: number;
  fixedMonthlyCost: number;
  extraExpenses: number;
  extraIncome: number;
}

export function calculateDailyProfit(inputs: ProfitInputs, isMonthly: boolean = false) {
  const {
    totalOrders, // إجمالي المرسلة
    deliveredCount, // عدد المسلَّمة
    returnedCount, // عدد المرتجعة
    refusedCount, // عدد المرفوضة
    sellPrice, // سعر البيع
    buyPrice, // تكلفة المنتج
    packagingCost, // تكلفة التغليف
    confirmationCost, // تكلفة التأكيد
    shippingCost, // تكلفة التوصيل
    returnCost, // رسوم المرتجعة (5)
    refusedCost, // خسارة المرفوضة (15)
    adSpend, // مبلغ الإعلانات
    fixedMonthlyCost,
    extraExpenses,
    extraIncome
  } = inputs;

  // ① تكلفة الإعلان لكل طلبية: مبلغ الإعلانات ÷ إجمالي المرسلة
  const adCostPerOrder = totalOrders > 0 ? adSpend / totalOrders : 0;

  // ② التكلفة الكاملة لكل مسلَّمة: تكلفة المنتج + تكلفة التوصيل + تكلفة التأكيد + تكلفة التغليف + تكلفة الإعلان/طلبية
  const fullCostPerDelivered = buyPrice + shippingCost + confirmationCost + packagingCost + adCostPerOrder;

  // ③ إجمالي تكاليف المسلَّمة: التكلفة الكاملة × عدد المسلَّمة
  const totalDeliveredCosts = fullCostPerDelivered * deliveredCount;

  // ④ رسوم المرتجعة: عدد المرتجعة × 5 درهم
  const returnFees = returnedCount * returnCost;

  // ⑤ خسارة المرفوضة: عدد المرفوضة × 15 درهم
  const refusalLoss = refusedCount * refusedCost;

  // ⑥ إجمالي المصاريف: إجمالي تكاليف المسلَّمة + رسوم المرتجعة + خسارة المرفوضة
  const totalExpenses = totalDeliveredCosts + returnFees + refusalLoss + extraExpenses;

  // ⑦ الإيرادات: عدد المسلَّمة × سعر البيع
  const revenue = (deliveredCount * sellPrice) + extraIncome;

  // ⑧ صافي الربح اليومي: الإيرادات - إجمالي المصاريف
  // (In monthly mode, we also subtract the fixed monthly cost)
  const netProfit = revenue - totalExpenses - (isMonthly ? fixedMonthlyCost : 0);

  // Indicators
  const successRate = totalOrders > 0 ? (deliveredCount / totalOrders) * 100 : 0;
  const adCostPerSale = deliveredCount > 0 ? adSpend / deliveredCount : 0; // CPO (تكلفة الإعلان لكل مسلَّمة)

  return {
    revenue,
    totalCosts: totalExpenses,
    netProfit,
    adCostPerOrder,
    adCostPerSale,
    successRate,
    profitPerDelivered: deliveredCount > 0 ? netProfit / deliveredCount : 0,
    returnedLoss: returnFees + refusalLoss,
    breakdown: {
      productCost: deliveredCount * buyPrice,
      adsCost: adCostPerOrder * deliveredCount,
      deliveryCost: deliveredCount * shippingCost,
      confirmationCost: deliveredCount * confirmationCost,
      returnCost: returnFees,
      refusedCost: refusalLoss,
      packagingCost: deliveredCount * packagingCost,
      fixedCost: isMonthly ? fixedMonthlyCost : 0,
      extraExpenses,
      fullCostPerDelivered,
      adCostPerOrder
    }
  };
}
