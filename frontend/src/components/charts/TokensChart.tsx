'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ChatMessage } from '@/types';

interface TokensChartProps {
  messages: ChatMessage[];
  className?: string;
}

interface ChartData {
  model: string;
  tokens: number;
  cost: number;
  responses: number;
}

export function TokensChart({ messages, className }: TokensChartProps) {
  // Aggregate data by model
  const chartData: ChartData[] = messages
    .filter(msg => msg.role === 'assistant' && msg.modelId && msg.metadata?.tokens)
    .reduce((acc, msg) => {
      const modelId = msg.modelId!;
      const existing = acc.find(item => item.model === modelId);
      
      if (existing) {
        existing.tokens += msg.metadata!.tokens!;
        existing.cost += msg.metadata?.cost || 0;
        existing.responses += 1;
      } else {
        acc.push({
          model: modelId,
          tokens: msg.metadata!.tokens!,
          cost: msg.metadata?.cost || 0,
          responses: 1,
        });
      }
      
      return acc;
    }, [] as ChartData[]);

  if (chartData.length === 0) {
    return (
      <div className={`flex items-center justify-center h-64 border border-border rounded-lg bg-card ${className}`}>
        <p className="text-muted-foreground">No token data available yet</p>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-popover border border-border rounded-lg p-3 shadow-md">
          <p className="font-semibold text-foreground">{label}</p>
          <p className="text-chart-1">
            Tokens: <span className="font-mono">{payload[0].value.toLocaleString()}</span>
          </p>
          <p className="text-chart-2">
            Cost: <span className="font-mono">${data.cost.toFixed(4)}</span>
          </p>
          <p className="text-muted-foreground">
            Responses: <span className="font-mono">{data.responses}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`bg-card border border-border rounded-lg p-4 ${className}`}>
      <h3 className="text-lg font-semibold text-foreground mb-4">Tokens per Model</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="model" 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            tickFormatter={(value) => value.toLocaleString()}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Bar 
            dataKey="tokens" 
            fill="hsl(var(--chart-1))" 
            name="Tokens"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}