'use client';

import { useAlertsStore, type Alert } from '@/store';
import { Bell, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react';
import { useState } from 'react';

export default function AlertsPage() {
  const { alerts, toggleAlert, deleteAlert, addAlert } = useAlertsStore();
  const [showForm, setShowForm] = useState(false);
  const [newAlert, setNewAlert] = useState<{ asset: string; condition: 'above' | 'below'; price: string }>({ asset: '', condition: 'above', price: '' });

  const handleAddAlert = () => {
    if (newAlert.asset && newAlert.price) {
      addAlert({
        asset: newAlert.asset.toUpperCase(),
        condition: newAlert.condition,
        price: `$${parseFloat(newAlert.price).toLocaleString()}`,
        enabled: true,
      });
      setNewAlert({ asset: '', condition: 'above', price: '' });
      setShowForm(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-prompt font-bold text-foreground">Price Alerts</h1>
          <p className="text-sm text-muted-foreground">Get notified when prices hit your targets</p>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium"
        >
          <Plus size={16} /> Create Alert
        </button>
      </div>

      {/* Create Alert Form */}
      {showForm && (
        <div className="bg-card rounded-lg p-5 card-shadow">
          <h3 className="font-prompt font-semibold text-card-foreground mb-4">New Alert</h3>
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="text-xs text-card-foreground/50 mb-1 block">Asset</label>
              <input
                type="text"
                placeholder="e.g. NVDA, BTC"
                value={newAlert.asset}
                onChange={(e) => setNewAlert({ ...newAlert, asset: e.target.value })}
                className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-card-foreground"
              />
            </div>
            <div className="w-32">
              <label className="text-xs text-card-foreground/50 mb-1 block">Condition</label>
              <select
                value={newAlert.condition}
                onChange={(e) => setNewAlert({ ...newAlert, condition: e.target.value as 'above' | 'below' })}
                className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-card-foreground"
              >
                <option value="above">Above</option>
                <option value="below">Below</option>
              </select>
            </div>
            <div className="w-40">
              <label className="text-xs text-card-foreground/50 mb-1 block">Target Price</label>
              <input
                type="number"
                placeholder="0.00"
                value={newAlert.price}
                onChange={(e) => setNewAlert({ ...newAlert, price: e.target.value })}
                className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-card-foreground"
              />
            </div>
            <button
              onClick={handleAddAlert}
              className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium"
            >
              Add
            </button>
          </div>
        </div>
      )}

      {/* Alerts List */}
      <div className="bg-card rounded-lg p-5 card-shadow">
        {alerts.length === 0 ? (
          <div className="text-center py-12">
            <Bell size={48} className="mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-card-foreground/50">No alerts yet</p>
            <p className="text-sm text-card-foreground/30">Create your first alert to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div 
                key={alert.id} 
                className="flex items-center justify-between p-4 bg-muted/30 rounded-lg"
              >
                <div className="flex items-center gap-4">
                  <button onClick={() => toggleAlert(alert.id)}>
                    {alert.enabled ? (
                      <ToggleRight size={24} className="text-primary" />
                    ) : (
                      <ToggleLeft size={24} className="text-muted-foreground" />
                    )}
                  </button>
                  <div>
                    <p className="font-semibold text-card-foreground">{alert.asset}</p>
                    <p className="text-sm text-card-foreground/50">
                      {alert.condition === 'above' ? 'Above' : 'Below'} {alert.price}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => deleteAlert(alert.id)}
                  className="text-card-foreground/50 hover:text-negative transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
