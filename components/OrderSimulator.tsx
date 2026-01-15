'use client';

import { useState } from 'react';
import { Advisory } from '@/types/advisory';

interface OrderSimulatorProps {
  advisory: Advisory;
}

const STAMP_DUTY = 0.001; // 0.1%
const COMMISSION = 0.0025; // 0.25%
const VAT = 0.16; // 16% on commission

export default function OrderSimulator({ advisory }: OrderSimulatorProps) {
  const [quantity, setQuantity] = useState(100);
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [limitPrice, setLimitPrice] = useState(advisory.price);

  const totalValue = quantity * advisory.price;
  const commission = totalValue * COMMISSION;
  const vatOnCommission = commission * VAT;
  const stampDuty = totalValue * STAMP_DUTY;
  const totalCost = totalValue + commission + vatOnCommission + stampDuty;
  const costPerShare = totalCost / quantity;

  const calculateTax = (value: number) => {
    const comm = value * COMMISSION;
    const vat = comm * VAT;
    const stamp = value * STAMP_DUTY;
    return { commission: comm, vat, stamp, total: comm + vat + stamp };
  };

  return (
    <div className="bg-navy/50 backdrop-blur-sm border border-neutral/20 rounded-lg p-6">
      <h3 className="text-xl font-semibold mb-4">Order Simulator</h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm text-neutral/70 mb-2">
            Order Type
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setOrderType('MARKET')}
              className={`px-4 py-2 rounded ${
                orderType === 'MARKET'
                  ? 'bg-bullish text-white'
                  : 'bg-neutral/20 text-neutral'
              }`}
            >
              Market
            </button>
            <button
              onClick={() => setOrderType('LIMIT')}
              className={`px-4 py-2 rounded ${
                orderType === 'LIMIT'
                  ? 'bg-bullish text-white'
                  : 'bg-neutral/20 text-neutral'
              }`}
            >
              Limit
            </button>
          </div>
        </div>

        {orderType === 'LIMIT' && (
          <div>
            <label className="block text-sm text-neutral/70 mb-2">
              Limit Price (KES)
            </label>
            <input
              type="number"
              value={limitPrice}
              onChange={(e) => setLimitPrice(parseFloat(e.target.value))}
              className="w-full px-3 py-2 bg-navy border border-neutral/30 rounded font-mono"
              step="0.01"
            />
          </div>
        )}

        <div>
          <label className="block text-sm text-neutral/70 mb-2">
            Quantity
          </label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
            className="w-full px-3 py-2 bg-navy border border-neutral/30 rounded font-mono"
            min="1"
          />
        </div>

        <div className="pt-4 border-t border-neutral/20 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-neutral/70">Share Value</span>
            <span className="font-mono">KES {totalValue.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-neutral/70">Commission (0.25%)</span>
            <span className="font-mono">KES {commission.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-neutral/70">VAT (16% on commission)</span>
            <span className="font-mono">KES {vatOnCommission.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-neutral/70">Stamp Duty (0.1%)</span>
            <span className="font-mono">KES {stampDuty.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-lg font-semibold pt-2 border-t border-neutral/20">
            <span>Total Cost</span>
            <span className="font-mono">KES {totalCost.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm text-neutral/70">
            <span>Cost per Share</span>
            <span className="font-mono">KES {costPerShare.toFixed(2)}</span>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral/20">
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded p-3 text-sm">
            <p className="font-semibold mb-1">⚠️ Disclaimer</p>
            <p className="text-neutral/80">
              Not a licensed financial advisor under CMA. This is a simulation
              for educational purposes. Always consult a licensed advisor before
              making investment decisions. Prioritize capital preservation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
