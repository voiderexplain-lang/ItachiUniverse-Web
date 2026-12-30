import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import { BackArrowIcon, TestsQuizIcon } from '../components/CustomIcons';

export default function TestsPage() {
  const { navigate, notify } = useApp();
  const [tests, setTests] = useState([]);
  const [vvi, setVvi] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest('/study/list');
        if (!active) return;
        setTests(Array.isArray(res?.tests) ? res.tests : []);
        setVvi(Array.isArray(res?.vvi) ? res.vvi : []);
      } catch (err) {
        if (active) notify(err.message || 'Unable to load tests');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [notify]);

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('home')} className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm">
          <BackArrowIcon className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Tests &amp; Quizzes</h1>
          <p className="text-xs text-slate-500">Objective tests &amp; VVI sets from Study Hub</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((n) => <div key={n} className="h-20 rounded-3xl skeleton" />)}</div>
      ) : tests.length === 0 && vvi.length === 0 ? (
        <div className="ed-card rounded-3xl p-8 text-center text-sm text-slate-500">
          No tests uploaded yet.
        </div>
      ) : (
        <div className="space-y-3">
          {tests.map((t) => (
            <div key={`t-${t.id}`} className="ed-card rounded-3xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <TestsQuizIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900 truncate">{t.title}</p>
                  <p className="text-xs text-slate-500">{t.question_count || 0} questions</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-600 text-xs font-bold shrink-0">MCQ</span>
            </div>
          ))}
          {vvi.map((v) => (
            <div key={`v-${v.id}`} className="ed-card rounded-3xl p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-sm text-slate-900 truncate">{v.title}</p>
                <p className="text-xs text-slate-500">VVI Set • {v.question_count || 0} questions</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold shrink-0">VVI</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
