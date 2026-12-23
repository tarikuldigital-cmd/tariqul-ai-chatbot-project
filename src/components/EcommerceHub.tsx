import React, { useState } from 'react';
import { Copy, Check, Calculator, ShoppingBag } from 'lucide-react';
import type { Lang } from '../types';
import type { AccentTheme } from '../theme';
import { streamChat } from '../api';

interface EcommerceHubProps {
  lang: Lang;
  accent: AccentTheme;
  onRequireLogin: () => void;
  onQuotaChange: (used: number, remaining: number, limit: number, isGuest: boolean) => void;
}

export function EcommerceHub({ lang, accent, onRequireLogin, onQuotaChange }: EcommerceHubProps) {
  const [subTab, setSubTab] = useState<'kit' | 'profit'>('kit');
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('Fashion & Clothing');
  const [price, setPrice] = useState('');
  const [keyFeature, setKeyFeature] = useState('');
  const [result, setResult] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Profit calculator inputs
  const [buyCost, setBuyCost] = useState('450');
  const [sellPrice, setSellPrice] = useState('950');
  const [deliveryCost, setDeliveryCost] = useState('80');
  const [adCost, setAdCost] = useState('120');
  const [packagingCost, setPackagingCost] = useState('25');
  const [returnRate, setReturnRate] = useState('10');

  const handleGenerateKit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() || loading) return;
    setLoading(true);
    setResult('');
    setError(null);

    const prompt =
      lang === 'bn'
        ? `একটি ই-কমার্স পণ্যের সম্পূর্ণ মার্কেটিং কিট তৈরি করে দাও। কোনো ভুয়া রিভিউ বা কাল্পনিক তথ্য দেবে না, যা দেওয়া আছে তার ওপর ভিত্তি করে লেখো।\nপণ্যের নাম: ${productName.trim()}\nক্যাটাগরি: ${category}\nমূল্য: ${price.trim() || 'উল্লেখ নেই'}\nমূল বৈশিষ্ট্য: ${keyFeature.trim() || 'উল্লেখ নেই'}\n\nযা যা থাকবে:\n১. ফেসবুকের জন্য ৩টি আলাদা ক্যাপশন\n২. একটি সংক্ষিপ্ত বিজ্ঞাপনের লেখা (Ad Copy)\n৩. প্রোডাক্ট পেজের বিবরণ\n৪. ৫টি প্রাসঙ্গিক হ্যাশট্যাগ\n৫. ক্রেতার সাধারণ ৩টি প্রশ্নের ভদ্র উত্তর`
        : `Create an honest e-commerce product marketing kit using only the facts below (no fake reviews or invented claims).\nProduct: ${productName.trim()}\nCategory: ${category}\nPrice: ${price.trim() || 'Not specified'}\nKey details: ${keyFeature.trim() || 'Not specified'}\n\nInclude:\n1. 3 distinct Facebook captions\n2. Short ad copy\n3. Product page description\n4. 5 relevant hashtags\n5. 3 polite FAQ replies`;

    let output = '';
    await streamChat(
      { message: prompt, mode: 'fast', history: [] },
      {
        onChunk: (chunk) => {
          output += chunk;
          setResult(output);
        },
        onDone: (info) => {
          setLoading(false);
          if (info.quota) {
            onQuotaChange(info.quota.used, info.quota.remaining, info.quota.limit, info.quota.isGuest);
          }
        },
        onError: (msg, code, q) => {
          setLoading(false);
          if (q) onQuotaChange(q.used, q.remaining, q.limit, q.isGuest);
          if (code === 'login_required') {
            onRequireLogin();
          } else {
            setError(msg);
          }
        },
      }
    );
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const buy = Math.max(0, Number(buyCost) || 0);
  const sell = Math.max(0, Number(sellPrice) || 0);
  const delivery = Math.max(0, Number(deliveryCost) || 0);
  const ad = Math.max(0, Number(adCost) || 0);
  const pkg = Math.max(0, Number(packagingCost) || 0);
  const ret = Math.min(90, Math.max(0, Number(returnRate) || 0)) / 100;

  const grossProfitPerOrder = sell - buy - pkg - ad;
  const effectiveNetProfit = sell * (1 - ret) - buy * (1 - ret) - pkg - ad - delivery * ret;
  const marginPct = sell > 0 ? (effectiveNetProfit / sell) * 100 : 0;
  const breakEvenPrice = ret < 1 ? (buy * (1 - ret) + pkg + ad + delivery * ret) / (1 - ret) : 0;

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight">
              {lang === 'bn' ? 'ই-কমার্স হাব' : 'E-Commerce Hub'}
            </h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {lang === 'bn'
                ? 'অনলাইন উদ্যোক্তাদের জন্য প্রোডাক্ট কিট ও লাভ–ক্ষতির হিসাব।'
                : 'Product marketing kits and exact unit economics for online sellers.'}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-neutral-200/70 dark:bg-neutral-800/80 text-xs shrink-0 self-start">
            <button
              onClick={() => setSubTab('kit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer transition whitespace-nowrap ${
                subTab === 'kit'
                  ? 'bg-white dark:bg-[#161c1a] text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <ShoppingBag size={14} />
              <span>{lang === 'bn' ? 'প্রোডাক্ট কিট' : 'Product Kit'}</span>
            </button>
            <button
              onClick={() => setSubTab('profit')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium cursor-pointer transition whitespace-nowrap ${
                subTab === 'profit'
                  ? 'bg-white dark:bg-[#161c1a] text-neutral-900 dark:text-neutral-100 shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              <Calculator size={14} />
              <span>{lang === 'bn' ? 'লাভ ক্যালকুলেটর' : 'Profit Calculator'}</span>
            </button>
          </div>
        </div>

        {subTab === 'kit' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={handleGenerateKit}
              className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 space-y-4"
            >
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  {lang === 'bn' ? 'পণ্যের নাম' : 'Product Name'}
                </label>
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder={lang === 'bn' ? 'যেমন: সুতি প্রিমিয়াম পাঞ্জাবি' : 'e.g. Cotton Panjabi'}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                  >
                    <option value="Fashion & Clothing">Fashion & Clothing</option>
                    <option value="Electronics & Gadgets">Electronics & Gadgets</option>
                    <option value="Beauty & Skincare">Beauty & Skincare</option>
                    <option value="Home & Kitchen">Home & Kitchen</option>
                    <option value="Food & Organic">Food & Organic</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    {lang === 'bn' ? 'দাম (ঐচ্ছিক)' : 'Price (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder={lang === 'bn' ? 'যেমন: ১,২৫০ টাকা' : 'e.g. 1250 BDT'}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  {lang === 'bn' ? 'পণ্যের আসল বৈশিষ্ট্য' : 'Verified Product Facts'}
                </label>
                <textarea
                  rows={3}
                  value={keyFeature}
                  onChange={(e) => setKeyFeature(e.target.value)}
                  placeholder={lang === 'bn' ? 'সাইজ, কাপড়, ওয়ারেন্টি বা ডেলিভারি তথ্য' : 'Size, material, warranty, or delivery details'}
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !productName.trim()}
                className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium cursor-pointer disabled:opacity-50 transition ${accent.solid}`}
              >
                {loading
                  ? lang === 'bn' ? 'কিট তৈরি হচ্ছে...' : 'Generating kit...'
                  : lang === 'bn' ? 'প্রোডাক্ট কিট তৈরি করুন' : 'Generate Product Kit'}
              </button>
            </form>

            <div className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 min-h-[300px] flex flex-col">
              <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3 mb-3">
                <h3 className="text-sm font-semibold">
                  {lang === 'bn' ? 'তৈরি করা কন্টেন্ট' : 'Generated Copy'}
                </h3>
                {result && (
                  <button
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    {copied ? <Check size={13} className={accent.text} /> : <Copy size={13} />}
                    <span>{copied ? (lang === 'bn' ? 'কপি হয়েছে' : 'Copied') : (lang === 'bn' ? 'কপি' : 'Copy')}</span>
                  </button>
                )}
              </div>

              {result ? (
                <div className="text-sm leading-7 whitespace-pre-wrap flex-1">{result}</div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-center text-sm text-neutral-500 dark:text-neutral-400 px-4">
                  {loading
                    ? lang === 'bn' ? 'উত্তর আসছে...' : 'Streaming output...'
                    : lang === 'bn'
                      ? 'বাঁ পাশে পণ্যের তথ্য লিখে সাবমিট করলে এখানে ক্যাপশন ও বিজ্ঞাপনের লেখা তৈরি হবে।'
                      : 'Fill in product details and generate to see your copy here.'}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { labelBn: 'কেনা খরচ (টাকা)', labelEn: 'Cost of Goods', val: buyCost, set: setBuyCost },
                { labelBn: 'বিক্রয় মূল্য (টাকা)', labelEn: 'Selling Price', val: sellPrice, set: setSellPrice },
                { labelBn: 'ডেলিভারি চার্জ', labelEn: 'Delivery Charge', val: deliveryCost, set: setDeliveryCost },
                { labelBn: 'অ্যাড খরচ / অর্ডার', labelEn: 'Ad Cost per Order', val: adCost, set: setAdCost },
                { labelBn: 'প্যাকেজিং খরচ', labelEn: 'Packaging Cost', val: packagingCost, set: setPackagingCost },
                { labelBn: 'রিটার্ন হার (%)', labelEn: 'Return Rate (%)', val: returnRate, set: setReturnRate },
              ].map((f, i) => (
                <div key={i} className="space-y-1.5">
                  <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    {lang === 'bn' ? f.labelBn : f.labelEn}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={f.val}
                    onChange={(e) => f.set(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg text-sm font-data bg-neutral-50 dark:bg-[#0f1312] border border-neutral-200 dark:border-neutral-800 outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-white dark:bg-[#161c1a] border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800">
              <div className="p-5 space-y-1">
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {lang === 'bn' ? 'রিটার্ন বাদে অর্ডারপ্রতি নিট লাভ' : 'Net Profit per Order (after returns)'}
                </p>
                <p
                  className={`text-3xl font-bold font-data ${
                    effectiveNetProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  ৳ {effectiveNetProfit.toFixed(2)}
                </p>
              </div>
              <div className="grid grid-cols-3 divide-x divide-neutral-200 dark:divide-neutral-800 text-sm">
                <div className="p-4 space-y-1">
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {lang === 'bn' ? 'মার্জিন' : 'Margin'}
                  </p>
                  <p className="font-semibold font-data">{marginPct.toFixed(1)}%</p>
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {lang === 'bn' ? 'ব্রেক-ইভেন' : 'Break-even'}
                  </p>
                  <p className="font-semibold font-data">৳ {breakEvenPrice.toFixed(0)}</p>
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {lang === 'bn' ? 'গ্রস লাভ' : 'Gross'}
                  </p>
                  <p className="font-semibold font-data">৳ {grossProfitPerOrder.toFixed(0)}</p>
                </div>
              </div>
              <p className="px-5 py-3 text-xs text-neutral-500 dark:text-neutral-400">
                {lang === 'bn'
                  ? 'হিসাব: রিটার্ন অর্ডারের ডেলিভারি খরচ ও প্রতিটি অর্ডারের অ্যাড/প্যাকেজিং খরচ ধরে নির্ণয় করা হয়েছে।'
                  : 'Formula includes return delivery loss plus ad and packaging cost on every dispatched order.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
