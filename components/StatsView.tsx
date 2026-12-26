import React, { useState } from 'react';
import { BarChart2, Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { toLocalDateString } from '../data/ram_prasad/adherence';
import { Reminder } from '../types';

interface StatsViewProps {
  medications: Reminder[];
  onExportCSV: () => void;
}

export const StatsView = ({ medications, onExportCSV }: StatsViewProps) => {
    const [statsViewMode, setStatsViewMode] = useState<'daily' | 'monthly'>('daily');

    // Calculate Stats based on view mode
    let chartData: any[] = [];
    const historyFlat = medications.flatMap(m => m.history.map(h => ({...h, medName: m.name})));

    if (statsViewMode === 'daily') {
        // Last 7 days breakdown
        const last7Days = Array.from({length: 7}, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (6 - i));
            return toLocalDateString(d);
        });

        chartData = last7Days.map(date => {
            const dayRecs = historyFlat.filter(h => h.date === date);
            const taken = dayRecs.filter(h => h.status === 'taken').length;
            const skipped = dayRecs.filter(h => h.status === 'skipped').length;
            return { name: date.substring(5), taken, skipped, total: taken+skipped };
        });
    } else {
        // Monthly view (last 30 days) - Adherence Percentage
        const last30Days = Array.from({length: 30}, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (29 - i));
            return toLocalDateString(d);
        });
        chartData = last30Days.map(date => {
            const dayRecs = historyFlat.filter(h => h.date === date);
            const taken = dayRecs.filter(h => h.status === 'taken').length;
            const total = dayRecs.length;
            const percentage = total > 0 ? Math.round((taken/total)*100) : 0;
            return { name: date.substring(8), percentage };
        });
    }
    
    return (
      <div className="p-6 bg-slate-50 h-full overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-800 flex items-center"><BarChart2 className="mr-2 text-emerald-600" /> Stats</h2>
              <div className="flex bg-slate-200 rounded-lg p-1">
                  <button onClick={() => setStatsViewMode('daily')} className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${statsViewMode === 'daily' ? 'bg-white shadow text-emerald-600' : 'text-slate-500'}`}>Daily</button>
                  <button onClick={() => setStatsViewMode('monthly')} className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${statsViewMode === 'monthly' ? 'bg-white shadow text-emerald-600' : 'text-slate-500'}`}>Monthly</button>
              </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6">
              <h3 className="font-bold text-slate-700 mb-4 text-sm uppercase tracking-wide">
                  {statsViewMode === 'daily' ? 'Last 7 Days (Taken vs Skipped)' : 'Monthly Adherence %'}
              </h3>
              <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      {statsViewMode === 'daily' ? (
                          <BarChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                              <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                              <YAxis fontSize={12} tickLine={false} axisLine={false} />
                              <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius:'8px', border:'none', boxShadow:'0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                              <Legend iconType="circle" wrapperStyle={{fontSize:'12px', paddingTop:'10px'}} />
                              <Bar dataKey="taken" name="Taken" stackId="a" fill="#10b981" radius={[0,0,4,4]} barSize={20} />
                              <Bar dataKey="skipped" name="Skipped" stackId="a" fill="#ef4444" radius={[4,4,0,0]} barSize={20} />
                          </BarChart>
                      ) : (
                          <LineChart data={chartData}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                              <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} interval={2} />
                              <YAxis fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                              <Tooltip cursor={{stroke: '#e2e8f0'}} contentStyle={{borderRadius:'8px', border:'none', boxShadow:'0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                              <Line type="monotone" dataKey="percentage" name="Adherence %" stroke="#10b981" strokeWidth={3} dot={false} activeDot={{r: 6}} />
                          </LineChart>
                      )}
                  </ResponsiveContainer>
              </div>
          </div>

          <button onClick={onExportCSV} className="w-full bg-slate-100 text-slate-600 py-3 rounded-xl font-bold flex items-center justify-center hover:bg-slate-200 border border-slate-200">
              <Download className="mr-2 w-5 h-5" /> Download CSV Report
          </button>
          <p className="text-center text-xs text-slate-400 mt-4 px-8">Downloading the report will allow you to share your detailed adherence history with your doctor.</p>
      </div>
    );
};
