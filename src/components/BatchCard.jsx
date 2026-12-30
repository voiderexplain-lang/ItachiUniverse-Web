import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatProfileName } from '../utils/formatters';

export default function BatchCard({ course, instituteName = '' }) {
  const { openCourse } = useApp();

  return (
    <article
      onClick={() => openCourse(course)}
      className="ed-card ed-card-hover rounded-3xl overflow-hidden flex flex-col justify-between cursor-pointer active:scale-[0.99]"
    >
      <div>
        <div className="relative h-32 bg-gradient-to-br from-[#2B0E17] via-[#7A1629] to-[#C81E3A] flex items-center justify-center overflow-hidden">
          {course.thumbnail ? (
            <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="p-4 text-center text-white space-y-1.5">
              <div className="mx-auto w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <p className="font-bold text-xs leading-snug line-clamp-2">{course.title}</p>
            </div>
          )}
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 text-brand-700 text-[10px] font-bold shadow-sm">
            {course.lang || 'Hinglish'}
          </span>
        </div>

        <div className="p-4 space-y-1.5">
          {instituteName && (
            <p className="text-[11px] font-semibold text-brand-600 truncate">
              {formatProfileName(instituteName)}
            </p>
          )}
          <h3 className="font-bold text-[15px] text-slate-900 leading-snug line-clamp-2">
            {course.title}
          </h3>
          <p className="text-xs text-slate-500 truncate">{course.audience || 'Active Batch'}</p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-1">
        <button
          onClick={(e) => { e.stopPropagation(); openCourse(course); }}
          className="w-full py-2.5 px-4 rounded-2xl bg-brand-50 hover:bg-brand-600 text-brand-600 hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
        >
          <span>Open Batch</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}
