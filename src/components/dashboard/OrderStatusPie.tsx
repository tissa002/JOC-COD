import React from 'react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

interface OrderStatusPieProps {
  data: any[];
  totalOrders: number;
  isRtl: boolean;
}

const OrderStatusPie: React.FC<OrderStatusPieProps> = ({ data, totalOrders, isRtl }) => {
  return (
    <div className="col-span-12 lg:col-span-4 app-card border-none shadow-soft flex flex-col">
      <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight mb-6">
        {isRtl ? 'حالات الطلبات' : 'Order Status'}
      </h3>
      <div className="flex-1 flex flex-col justify-center">
        <div className="h-48 w-full relative">
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{totalOrders}</span>
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'طلب' : 'Orders'}</span>
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={75}
                paddingAngle={8}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-6">
          {data.map((item) => (
            <div key={item.name} className="flex flex-col p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 mb-0.5">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.color }}></div>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{item.name}</span>
              </div>
              <span className="text-base font-black text-slate-900 dark:text-white">{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrderStatusPie;
