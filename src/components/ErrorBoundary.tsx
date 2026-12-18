import React, { ErrorInfo, ReactNode } from 'react';
import { RotateCcw, AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetCache = () => {
    try {
      localStorage.removeItem('ead_teclado_users');
      localStorage.removeItem('ead_teclado_modules');
      localStorage.removeItem('ead_teclado_codes');
      localStorage.removeItem('ead_teclado_pastor_msg');
      localStorage.removeItem('ead_teclado_read_notifs');
      localStorage.removeItem('ead_teclado_current_userid');
    } catch (e) {
      console.warn('Erro ao limpar localStorage:', e);
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-sky-50 text-slate-900 flex items-center justify-center p-4">
          <div className="bg-white border border-sky-200 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-sky-100 text-sky-600 rounded-2xl border border-sky-200 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Algo inesperado aconteceu
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                O aplicativo encontrou uma divergência temporária de dados. Você pode recarregar a página ou restaurar a sessão para continuar seus estudos.
              </p>
            </div>

            {this.state.error && (
              <div className="bg-rose-50 border border-rose-200 p-3.5 rounded-xl text-left text-xs font-mono text-rose-800 max-h-32 overflow-y-auto">
                <p className="font-bold text-rose-700">Mensagem de erro:</p>
                <p className="text-[11px] break-all">{this.state.error.toString()}</p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={this.handleReload}
                className="w-full sm:flex-1 py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Recarregar Página</span>
              </button>

              <button
                onClick={this.handleResetCache}
                className="w-full sm:flex-1 py-3 px-4 bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold text-xs rounded-xl transition-all border border-sky-200 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-sky-600" />
                <span>Restaurar Padrão</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
