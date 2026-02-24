"use client";

import React, { useState, useEffect } from 'react';
import { ShoppingCart, User, LogOut, CheckCircle, Package, Shield, Truck, Menu, X } from 'lucide-react';

// 注意：在实际的本地 Next.js 项目中，您应该使用 npm install @supabase/supabase-js
// 这里为了在预览环境运行，我们通过动态加载脚本引入 Supabase SDK

declare global {
  interface Window {
    supabase?: {
      createClient: (url: string, key: string) => any;
    };
  }
}

const DEBUG_ENDPOINT = 'http://127.0.0.1:7913/ingest/a7e0c48f-1413-45f4-bf3a-e44180092fc1';
const DEBUG_SESSION_ID = '8aadf0';

type DebugLogPayload = {
  runId: string;
  hypothesisId: string;
  location: string;
  message: string;
  data: Record<string, unknown>;
};

const debugLog = (payload: DebugLogPayload) => {
  fetch(DEBUG_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Debug-Session-Id': DEBUG_SESSION_ID,
    },
    body: JSON.stringify({
      sessionId: DEBUG_SESSION_ID,
      ...payload,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
};

const CONFIG = {
  productName: "AI Smart Watch Pro",
  price: 299,
  description: "下一代智能穿戴设备，搭载自研 AI 芯片，实时监测你的健康与效率。"
};

export default function App() {
  // 状态管理
  const [supabase, setSupabase] = useState<any | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [bookingStatus, setBookingStatus] = useState('idle'); // 'idle' | 'loading' | 'success'
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errorMsg, setErrorMsg] = useState('');

  // 初始化 Supabase 并监听登录状态
  useEffect(() => {
    const initSupabase = async () => {
      // 动态加载脚本以避免环境编译错误
      if (!window.supabase) {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
        script.async = true;
        document.body.appendChild(script);
        
        script.onload = () => setupClient();
      } else {
        setupClient();
      }
    };

    const setupClient = () => {
      try {
        // 使用您提供的凭据
        const supabaseUrl = 'https://wpqhzhfmdwapbfxzhqpy.supabase.co';
        const supabaseKey = 'sb_publishable_yVM81OVZ5NMXqluMoDSJhw_gcIkSVus';
        
        const client = window.supabase?.createClient(supabaseUrl, supabaseKey);
        // #region agent log
        debugLog({
          runId: 'supabase-init',
          hypothesisId: 'H2',
          location: 'app/page.tsx:setupClient',
          message: 'Supabase client created',
          data: { hasClient: !!client },
        });
        // #endregion
        setSupabase(client);

        // 获取当前会话状态
        client.auth.getSession().then(
          ({ data: { session } }: { data: { session: { user?: any } | null } }) => {
          setUser(session?.user ?? null);
        });

        // 监听身份验证状态变化 (登录、登出、Token 更新)
        const { data: { subscription } } = client.auth.onAuthStateChange(
          (_event: any, session: { user?: any } | null) => {
            setUser(session?.user ?? null);
          }
        );

        return () => subscription.unsubscribe();
      } catch (err) {
        console.error("Supabase 初始化失败:", err);
      }
    };

    initSupabase();
  }, []);

  // 身份验证逻辑 (登录/注册)
  const handleAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    if (!supabase) return;

    let result;
    try {
      if (authMode === 'register') {
        result = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
        });
      } else {
        result = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });
      }

      if (result.error) {
        setErrorMsg(result.error.message);
        console.error("认证错误:", result.error.message);
      } else {
        setIsAuthModalOpen(false);
        setFormData({ email: '', password: '' });
      }
    } catch (err) {
      setErrorMsg("发生意外错误，请重试");
    }
  };

  // 退出登录
  const handleSignOut = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) console.error("登出失败:", error.message);
    }
  };

  // 预订逻辑 (插入数据到 Supabase)
  const handleBooking = async () => {
    if (!user) {
      setAuthMode('login');
      setIsAuthModalOpen(true);
      return;
    }

    if (!supabase) return;

    setBookingStatus('loading');

    try {
      const { error } = await supabase
        .from('bookings')
        .insert([
          { 
            user_id: user.id, 
            product_id: 1, 
            quantity: 1,
            status: 'pending'
          }
        ]);

      if (error) {
        // 如果报错 "Database error saving new user"，通常是后端 RLS 策略拒绝或表结构不匹配
        console.error('预订数据保存失败:', error.message);
        alert(`保存失败: ${error.message}\n请检查 Supabase 数据库的 RLS 策略是否允许 Insert 操作。`);
        setBookingStatus('idle');
      } else {
        setBookingStatus('success');
        setTimeout(() => setBookingStatus('idle'), 3000);
      }
    } catch (err) {
      console.error("预订过程发生异常:", err);
      setBookingStatus('idle');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* 导航栏 */}
      <nav className="fixed w-full bg-white/80 backdrop-blur-md z-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-indigo-200 shadow-lg">
                <Package className="text-white w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight">FutureTech</span>
            </div>
            
            {/* 桌面导航 */}
            <div className="hidden md:flex items-center gap-8 text-sm font-medium">
              <a href="#features" className="text-slate-600 hover:text-indigo-600 transition">特性介绍</a>
              {user ? (
                <div className="flex items-center gap-4 bg-slate-100 px-3 py-1.5 rounded-full">
                  <span className="text-slate-600 max-w-[150px] truncate">{user.email}</span>
                  <button onClick={handleSignOut} className="p-1 hover:text-red-500 transition">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => { setIsAuthModalOpen(true); setErrorMsg(''); }}
                  className="bg-indigo-600 text-white px-5 py-2 rounded-full hover:bg-indigo-700 transition shadow-md"
                >
                  登录 / 注册
                </button>
              )}
            </div>

            <div className="md:hidden">
              <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2">
                {isMenuOpen ? <X /> : <Menu />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div className="text-center md:text-left">
            <span className="inline-block px-4 py-1.5 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold tracking-widest uppercase mb-6 shadow-sm border border-indigo-100">
              Limited Pre-order Now Open
            </span>
            <h1 className="text-5xl md:text-7xl font-black leading-tight mb-6 tracking-tighter">
              重塑你的 <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">智能生活</span>
            </h1>
            <p className="text-lg text-slate-500 mb-10 max-w-lg mx-auto md:mx-0 leading-relaxed">
              {CONFIG.description} 加入数千名先行者的行列，首批用户可享 20% 专属折扣。
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
              <button 
                onClick={handleBooking}
                disabled={bookingStatus === 'loading'}
                className="bg-slate-900 text-white px-10 py-5 rounded-2xl font-bold text-lg hover:bg-indigo-600 transition transform hover:-translate-y-1 shadow-2xl disabled:opacity-50"
              >
                {bookingStatus === 'loading' ? '正在处理中...' : `立即预订 — ¥${CONFIG.price}`}
              </button>
              <button className="bg-white border border-slate-200 px-10 py-5 rounded-2xl font-bold text-lg hover:bg-slate-50 transition shadow-sm">
                查看演示
              </button>
            </div>
            
            {bookingStatus === 'success' && (
              <div className="mt-6 flex items-center justify-center md:justify-start gap-3 text-emerald-600 font-semibold animate-pulse">
                <CheckCircle className="w-6 h-6" />
                <span>预订请求已发送！请查看您的邮箱确认单。</span>
              </div>
            )}
          </div>
          
          <div className="relative group">
            <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-[3rem] opacity-20 blur-2xl group-hover:opacity-30 transition duration-1000"></div>
            <div className="relative aspect-square bg-white border border-slate-100 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col items-center justify-center p-12 transition transform hover:rotate-1">
               <Package size={140} strokeWidth={1} className="text-indigo-600 mb-6 opacity-90" />
               <div className="text-center">
                 <h3 className="text-2xl font-black text-slate-800">{CONFIG.productName}</h3>
                 <p className="text-slate-400 mt-2">Premium Wearable Technology</p>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* 特性展示 */}
      <section id="features" className="py-24 bg-white border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-3 gap-12">
          {[
            { icon: <Shield className="w-10 h-10 text-indigo-500" />, title: "军工级安全", desc: "采用金融级加密芯片，您的每一份健康数据都仅存于本地。" },
            { icon: <Truck className="w-10 h-10 text-indigo-500" />, title: "极速配送", desc: "全球 48 小时顺丰/DHL 到货，享受拆箱即用的快感。" },
            { icon: <User className="w-10 h-10 text-indigo-500" />, title: "专属顾问", desc: "每位预订用户将获得为期一年的专业健康调优顾问服务。" }
          ].map((item, idx) => (
            <div key={idx} className="group p-2">
              <div className="mb-6 inline-block p-4 bg-slate-50 rounded-2xl group-hover:bg-indigo-50 transition-colors duration-300">{item.icon}</div>
              <h3 className="text-xl font-bold mb-4">{item.title}</h3>
              <p className="text-slate-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 认证模态框 */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl max-w-md w-full p-10 relative border border-slate-100 animate-in fade-in zoom-in duration-300">
            <button 
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-900 transition hover:bg-slate-100 rounded-full"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="text-center mb-10">
              <h2 className="text-3xl font-black mb-3 text-slate-900">
                {authMode === 'login' ? '欢迎回来' : '立即注册'}
              </h2>
              <p className="text-slate-500">
                {authMode === 'login' ? '登录以继续您的预订' : '创建一个账户来管理您的订单'}
              </p>
            </div>

            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 flex items-start gap-2">
                <span className="font-bold">!</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 px-1">电子邮箱</label>
                <input 
                  type="email" 
                  required
                  className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition"
                  placeholder="name@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 px-1">设置密码</label>
                <input 
                  type="password" 
                  required
                  minLength={6}
                  className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition"
                  placeholder="至少 6 位字符"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                />
              </div>
              <button className="w-full bg-slate-900 text-white py-5 rounded-2xl font-bold hover:bg-indigo-600 transition shadow-xl mt-4">
                {authMode === 'login' ? '登 录' : '注 册 账 户'}
              </button>
            </form>
            
            <div className="mt-8 text-center">
              <button 
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login');
                  setErrorMsg('');
                }}
                className="text-slate-500 hover:text-indigo-600 text-sm font-semibold transition"
              >
                {authMode === 'login' ? '没有账号？立即加入我们' : '已有账号？返回登录'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 页脚 */}
      <footer className="bg-slate-50 py-20 px-4 border-t border-slate-200">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex justify-center gap-2 items-center mb-8">
            <Package className="text-indigo-600 w-6 h-6" />
            <span className="font-bold tracking-widest text-slate-900">FUTURETECH</span>
          </div>
          <div className="flex flex-wrap justify-center gap-8 text-sm font-bold text-slate-400 mb-10">
            <a href="#" className="hover:text-indigo-600 transition">官方商城</a>
            <a href="#" className="hover:text-indigo-600 transition">开发者平台</a>
            <a href="#" className="hover:text-indigo-600 transition">支持中心</a>
            <a href="#" className="hover:text-indigo-600 transition">关于我们</a>
          </div>
          <p className="text-slate-400 text-xs">© 2024 FutureTech Wearables. Global Distribution. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}