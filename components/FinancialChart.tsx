import React from 'react';

interface FinancialChartProps {
    income: number;
    expenses: number;
}

const FinancialChart: React.FC<FinancialChartProps> = ({ income, expenses }) => {
    const total = Math.max(income, expenses, 1);
    const incomeHeight = (income / total) * 100;
    const expenseHeight = (expenses / total) * 100;
    const formatCurrency = (amount: number) => `₪${amount.toLocaleString()}`;

    const Bar: React.FC<{ label: string; value: number; height: number; color: string }> = ({ label, value, height, color }) => (
        <div className="flex flex-col items-center flex-1">
            <div className="w-full flex items-end justify-center" style={{ height: '120px' }}>
                <div
                    className={`w-10 rounded-t-md transition-all duration-500 ${color}`}
                    style={{ height: `${height}%` }}
                    title={formatCurrency(value)}
                ></div>
            </div>
            <p className="mt-2 text-sm font-semibold text-gray-700">{label}</p>
            <p className="text-xs text-gray-500">{formatCurrency(value)}</p>
        </div>
    );

    return (
        <div className="flex justify-around items-end h-full w-full pt-4">
            <Bar label="הכנסות" value={income} height={incomeHeight} color="bg-green-400" />
            <Bar label="הוצאות" value={expenses} height={expenseHeight} color="bg-red-400" />
        </div>
    );
};

export default FinancialChart;
