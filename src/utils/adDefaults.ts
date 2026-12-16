import { AdConfig, OfferingRecord } from '../types';

export const DEFAULT_AD_CONFIG: AdConfig = {
  enabled: true,
  frequencyLessons: 1, // Exibe anúncio a cada 1 aula de curso gratuito
  centsPerAdFreeDay: 10, // R$ 0,10 por cada 1 dia sem anúncios (ex: R$ 0,50 = 5 dias, R$ 5,00 = 50 dias)
  pixKey: "pix@tecladodozero.com.br",
  pixQrCodeUrl: "https://images.unsplash.com/photo-1628102491629-778571d893a3?w=300&auto=format&fit=crop&q=80",
  adOrderMode: 'sequential',
  disableContributionMessages: false,
  triggerModes: {
    lessonCountEnabled: true,
    timeBasedEnabled: false,
    afterLoginEnabled: false,
    afterCourseCompletionEnabled: false,
    afterQuizEnabled: false,
  },
  timeBasedIntervalValue: 3,
  timeBasedIntervalUnit: 'minutes',
  videos: [
    {
      id: "ad_1",
      title: "Anúncio Oficial: Escola Teclado do Zero",
      description: "Apoie o ministério de louvor! Oferte para manter os cursos gratuitos no ar.",
      youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      youtubeVideoId: "dQw4w9WgXcQ",
      durationSeconds: 15,
      skipAfterSeconds: 5
    },
    {
      id: "ad_2",
      title: "Seja um Mantenedor da Plataforma",
      description: "Oferte a partir de R$ 0,10 e ganhe dias de acesso a todos os cursos totalmente livres de anúncios!",
      youtubeUrl: "https://www.youtube.com/watch?v=3JZ_D3ELwOQ",
      youtubeVideoId: "3JZ_D3ELwOQ",
      durationSeconds: 20,
      skipAfterSeconds: 5
    }
  ]
};

export const INITIAL_OFFERINGS: OfferingRecord[] = [
  {
    id: "off_1",
    studentId: "usr_aluno_1",
    studentName: "João Silva",
    studentEmail: "joao.aluno@igreja.com",
    congregation: "Sede Central",
    amountReais: 5.00,
    adFreeDaysGranted: 50,
    offeredAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    approvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    status: "approved",
    note: "Oferta via Pix aprovada pelo admin"
  }
];
