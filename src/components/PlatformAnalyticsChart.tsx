import React from 'react';
import { User, CourseModule } from '../types';
import { INITIAL_MODULES } from '../data/mockData';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid, Legend, Cell, PieChart, Pie } from 'recharts';
import { BarChart2, TrendingUp, Users, Award, BookOpen, Clock, ShieldCheck, AlertTriangle } from 'lucide-react';

interface PlatformAnalyticsChartProps {
  students: User[];
  modules?: CourseModule[];
  title?: string;
  subtitle?: string;
  isPastorView?: boolean;
}

export const PlatformAnalyticsChart: React.FC<PlatformAnalyticsChartProps> = ({
  students = [],
  modules = INITIAL_MODULES,
  title = "Análise de Progresso e Uso da Plataforma",
  subtitle = "Métricas em tempo real de visualização de aulas e aprovação nos quizzes",
  isPastorView = false
}) => {
  const allLessons = (modules || []).flatMap(m => m?.lessons || []);

  // 1. Data per module: completed count and average quiz score
  const moduleChartData = (modules || []).map(mod => {
    let completedCount = 0;
    let quizScoreSum = 0;
    let quizCount = 0;

    (mod?.lessons || []).forEach(les => {
      if (!les?.id) return;
      (students || []).forEach(st => {
        const prog = st?.progress?.[les.id];
        if (prog?.watchedVideo) {
          completedCount += 1;
        }
        if (prog?.quizPassed) {
          quizScoreSum += (prog.quizScore || 0);
          quizCount += 1;
        }
      });
    });

    const avgScore = quizCount > 0 ? Math.round(quizScoreSum / quizCount) : 0;

    return {
      name: (mod?.title || 'Módulo').split(':')[0], // e.g. "Módulo 1"
      fullName: mod?.title || 'Módulo',
      aulasConcluidas: completedCount,
      mediaQuiz: avgScore
    };
  });

  // 2. Access Status Distribution
  const now = Date.now();
  let activeCount = 0;
  let expiringSoonCount = 0; // < 24h
  let expiredOrPendingCount = 0;

  students.forEach(st => {
    if (!st.activeCodeUntil) {
      expiredOrPendingCount++;
      return;
    }
    const expMs = new Date(st.activeCodeUntil).getTime();
    const diffHours = (expMs - now) / (1000 * 60 * 60);

    if (diffHours <= 0) {
      expiredOrPendingCount++;
    } else if (diffHours <= 24) {
      expiringSoonCount++;
    } else {
      activeCount++;
    }
  });

  const accessDistributionData = [
    { name: 'Acesso Ativo (>24h)', value: activeCount, color: '#10b981' },
    { name: 'Expirando em <24h ⚠️', value: expiringSoonCount, color: '#f59e0b' },
    { name: 'Pendente / Expirado', value: expiredOrPendingCount, color: '#ef4444' }
  ];

  // 3. Student Activity Level Ranking / Top Students
  const studentActivityData = students.slice(0, 8).map(st => {
    let completed = 0;
    let quizPassed = 0;
    const progress = st.progress || {};
    Object.values(progress).forEach((p: any) => {
      if (p?.watchedVideo) completed++;
      if (p?.quizPassed) quizPassed++;
    });
    return {
      name: st.name.split(' ')[0], // First name for clean XAxis display
      fullName: st.name,
      aulas: completed,
      quizzes: quizPassed
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-amber-600" />
            {title}
          </h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold bg-emerald-100 text-emerald-900 px-3 py-1 rounded-xl border border-emerald-200 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            {students.length} Alunos Monitorados
          </span>
          {expiringSoonCount > 0 && (
            <span className="text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-xl border border-amber-300 flex items-center gap-1.5 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              {expiringSoonCount} Expira(m) em &lt;24h
            </span>
          )}
        </div>
      </div>

      {/* Grid of Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-w-0">
        {/* Chart 1: Completed Lessons per Module */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-600" />
              Aulas Assistidas e Concluídas por Módulo
            </h4>
            <p className="text-xs text-slate-500 mb-4">Total acumulado de aulas concluídas pelos alunos</p>
          </div>
          <div className="w-full" style={{ height: 250, minHeight: 250, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={moduleChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(val: any) => [`${val} aulas`, 'Concluídas']}
                />
                <Bar dataKey="aulasConcluidas" fill="#f59e0b" radius={[6, 6, 0, 0]} name="Aulas Concluídas" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Average Quiz Score per Module */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              Média de Nota nos Quizzes por Módulo (%)
            </h4>
            <p className="text-xs text-slate-500 mb-4">Aproveitamento médio dos alunos em cada quiz</p>
          </div>
          <div className="w-full" style={{ height: 250, minHeight: 250, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={moduleChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(val: any) => [`${val}%`, 'Nota Média']}
                />
                <Area type="monotone" dataKey="mediaQuiz" stroke="#10b981" fill="#d1fae5" strokeWidth={2} name="Média Quiz %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Access Status Distribution */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-600" />
              Status dos Acessos à Plataforma
            </h4>
            <p className="text-xs text-slate-500 mb-4">Alunos com acesso ativo vs expirando em menos de 24h</p>
          </div>
          <div className="w-full flex items-center justify-center" style={{ height: 250, minHeight: 250, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <Pie
                  data={accessDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {accessDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  formatter={(val: any) => [`${val} aluno(s)`, 'Quantidade']}
                />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Activity by Student */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-600" />
              Aulas Concluídas e Quizzes por Aluno
            </h4>
            <p className="text-xs text-slate-500 mb-4">Comparativo individual entre os alunos mais engajados</p>
          </div>
          <div className="w-full" style={{ height: 250, minHeight: 250, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={studentActivityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="aulas" fill="#a855f7" radius={[4, 4, 0, 0]} name="Aulas Assistidas" />
                <Bar dataKey="quizzes" fill="#10b981" radius={[4, 4, 0, 0]} name="Quizzes Aprovados" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
