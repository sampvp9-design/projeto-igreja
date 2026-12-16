import React, { useState } from 'react';
import { AppNotification } from '../types';
import { Bell, CheckCheck, AlertTriangle, Church, ChevronRight, X, Info, Check, Maximize2, Minimize2 } from 'lucide-react';
import { useDraggableScroll } from '../hooks/useDraggableScroll';

interface NotificationCenterProps {
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onNotificationAction?: (notification: AppNotification) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onNotificationAction
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | 'access'>('all');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const filterScrollRef = useDraggableScroll<HTMLDivElement>();

  const unreadCount = notifications.filter(n => !n.read).length;

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.read;
    if (filter === 'access') return n.type === 'access_expiration';
    return true;
  });

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const getNotificationIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'access_expiration':
        return (
          <div className="p-2 bg-amber-500/15 text-amber-600 rounded-xl shrink-0 border border-amber-300/60">
            <AlertTriangle className="w-4 h-4" />
          </div>
        );
      case 'announcement':
      default:
        return (
          <div className="p-2 bg-emerald-500/15 text-emerald-600 rounded-xl shrink-0 border border-emerald-300/60">
            <Church className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="relative inline-block text-left">
      {/* Bell Button */}
      <button
        id="btn-notification-bell"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500/20"
        title="Central de Notificações"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-sky-600 text-[10px] font-black text-white items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      {/* Popover */}
      {isOpen && (
        <>
          {/* Backdrop overlay for mobile click outside */}
          <div
            className="fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-xs sm:hidden"
            onClick={() => setIsOpen(false)}
          />

          <div className="fixed sm:absolute top-16 sm:top-full left-3 right-3 sm:left-auto sm:right-0 sm:mt-2 z-50 w-auto sm:w-96 max-w-[calc(100vw-1.5rem)] max-h-[82vh] flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Popover Header */}
            <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                <h4 className="font-extrabold text-sm">Notificações</h4>
                {unreadCount > 0 && (
                  <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                    {unreadCount} nova{unreadCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    id="btn-mark-all-notifications-read"
                    onClick={onMarkAllAsRead}
                    className="text-[11px] font-bold text-amber-300 hover:text-white flex items-center gap-1 transition-colors"
                    title="Marcar todas como lidas"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Marcar Lidas</span>
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div ref={filterScrollRef} className="flex items-center gap-1 p-2 bg-slate-50 border-b border-slate-100 overflow-x-auto text-[11px] font-bold shrink-0">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-full transition-colors whitespace-nowrap ${
                  filter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                Todas ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('unread')}
                className={`px-3 py-1 rounded-full transition-colors whitespace-nowrap ${
                  filter === 'unread' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                Não Lidas ({unreadCount})
              </button>
              <button
                onClick={() => setFilter('access')}
                className={`px-3 py-1 rounded-full transition-colors whitespace-nowrap ${
                  filter === 'access' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                Acesso
              </button>
            </div>

            {/* Notification List */}
            <div className="flex-1 max-h-80 overflow-y-auto divide-y divide-slate-100">
              {filteredNotifications.length > 0 ? (
                filteredNotifications.map((notif) => {
                  const isExpanded = expandedIds.includes(notif.id);
                  return (
                    <div
                      key={notif.id}
                      className={`p-4 transition-colors relative flex items-start gap-3 ${
                        notif.read ? 'bg-white opacity-85 hover:opacity-100' : 'bg-amber-50/50 hover:bg-amber-50/90'
                      }`}
                    >
                      {!notif.read && (
                        <span className="absolute top-4 right-3 w-2 h-2 rounded-full bg-amber-500" />
                      )}

                      {getNotificationIcon(notif.type)}

                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <h5 className="font-extrabold text-xs text-slate-900 truncate">{notif.title}</h5>
                          <span className="text-[10px] text-slate-400 font-medium shrink-0">{notif.createdAt}</span>
                        </div>
                        
                        <p className={`text-[11px] text-slate-600 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
                          {notif.message}
                        </p>

                        {/* Action buttons bar: Ampliar, Marcar como lida, Ação específica */}
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100/80 gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => toggleExpand(notif.id, e)}
                              className="text-[10px] font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded transition-colors"
                            >
                              {isExpanded ? (
                                <>
                                  <Minimize2 className="w-3 h-3" />
                                  <span>Recolher</span>
                                </>
                              ) : (
                                <>
                                  <Maximize2 className="w-3 h-3" />
                                  <span>Ampliar</span>
                                </>
                              )}
                            </button>

                            {!notif.read && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMarkAsRead(notif.id);
                                }}
                                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded transition-colors"
                                title="Marcar apenas esta mensagem como lida"
                              >
                                <Check className="w-3 h-3" />
                                <span>Marcar Lida</span>
                              </button>
                            )}
                          </div>

                          {notif.actionLabel && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onMarkAsRead(notif.id);
                                if (onNotificationAction) {
                                  onNotificationAction(notif);
                                }
                                setIsOpen(false);
                              }}
                              className="px-3 py-1 bg-slate-900 hover:bg-amber-600 text-white text-[10px] font-extrabold rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                            >
                              <span>{notif.actionLabel}</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  <Info className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-semibold text-slate-600">Nenhuma notificação encontrada.</p>
                  <p className="text-[11px] mt-0.5">Você está em dia com todas as novidades!</p>
                </div>
              )}
            </div>

            {/* Popover Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-100 text-center shrink-0">
              <span className="text-[10px] text-slate-400 font-medium">
                TECLADO DO ZERO • EAD Ministerial
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
