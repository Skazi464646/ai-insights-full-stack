'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ChatMessage } from '@/types';

interface LatencyChartProps {
  messages: ChatMessage[];
  className?: string;
}

interface ChartData {
  timestamp: string;
  time: number;
  [key: string]: any; // For dynamic model keys
}

export function LatencyChart({ messages, className }: LatencyChartProps) {
  // Process messages to create time series data
  const modelMessages = messages
    .filter(msg => msg.role === 'assistant' && msg.modelId && msg.metadata?.latencyMs)
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  if (modelMessages.length === 0) {
    return (
      <div className={`flex items-center justify-center h-64 border border-border rounded-lg bg-card ${className}`}>
        <p className="text-muted-foreground">No latency data available yet</p>
      </div>
    );
  }

  // Get unique models
  const models = Array.from(new Set(modelMessages.map(msg => msg.modelId!)));
  const modelColors = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
  ];

  // Create time series data
  const chartData: ChartData[] = [];
  const dataMap = new Map<string, ChartData>();

  modelMessages.forEach((msg, index) => {
    const timeKey = msg.timestamp.toISOString();
    const modelId = msg.modelId!;
    const latency = msg.metadata!.latencyMs!;

    if (!dataMap.has(timeKey)) {
      dataMap.set(timeKey, {
        timestamp: msg.timestamp.toLocaleTimeString(),
        time: msg.timestamp.getTime(),
      });
    }

    const dataPoint = dataMap.get(timeKey)!;
    dataPoint[modelId] = latency;
  });

  // Convert map to array and sort by time
  const sortedData = Array.from(dataMap.values()).sort((a, b) => a.time - b.time);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border rounded-lg p-3 shadow-md">
          <p className="font-semibold text-foreground mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }}>
              {entry.dataKey}: <span className="font-mono">{entry.value}ms</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={`bg-card border border-border rounded-lg p-4 ${className}`}>
      <h3 className="text-lg font-semibold text-foreground mb-4">Response Latency Over Time</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={sortedData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="timestamp" 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            tickFormatter={(value) => `${value}ms`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          {models.map((model, index) => (
            <Line
              key={model}
              type="monotone"
              dataKey={model}
              stroke={modelColors[index % modelColors.length]}
              strokeWidth={2}
              dot={{ fill: modelColors[index % modelColors.length], r: 4 }}
              connectNulls={false}
              name={model}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}