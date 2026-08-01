'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type DataPoint = {
  name: string;
  spent: number;
  budget: number;
};

type Props = {
  data: DataPoint[];
};

export function SpendingChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value: number) =>
            new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
          }
        />
        <Bar dataKey="budget" fill="#ddd6fe" radius={[4, 4, 0, 0]} name="Budget" />
        <Bar dataKey="spent" fill="#7c3aed" radius={[4, 4, 0, 0]} name="Spent" />
      </BarChart>
    </ResponsiveContainer>
  );
}
