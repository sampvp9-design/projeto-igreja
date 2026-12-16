import { CourseModule } from '../types';

export const INITIAL_MODULES: CourseModule[] = [
  {
    "id": "course_teclado",
    "title": "Teclado do Zero",
    "description": "Formação completa para tecladistas da igreja, do zero absoluto até a execução de hinos com unção e excelência.",
    "level": "Iniciante",
    "order": 1,
    "colorPaletteId": "nordic_slate",
    "isFree": true,
    "price": 0,
    "tagline": "Formação Completa • Teclado na Igreja",
    "category": "Louvor & Adoração",
    "badgeText": "POPULAR",
    "isOriginal": true,
    "coverImage": "https://images.unsplash.com/photo-1552422535-c45813c61732?w=600&auto=format&fit=crop&q=80",
    "backdropImage": "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=1200&auto=format&fit=crop&q=80",
    "lessons": [],
    "professorId": "prof_1",
    "professorName": "Prof. Teclado",
    "authorizedPastorIds": ["pastor_1"],
    "subModules": [
      {
        "id": "sub_mod_1",
        "title": "Módulo 1: Teclado do Zero na Igreja",
        "description": "Conhecendo o instrumento, notas musicais, teclas brancas e pretas, postura e seu primeiro acorde.",
        "order": 1,
        "lessons": [
          {
            "id": "les_1_1",
            "moduleId": "sub_mod_1",
            "title": "Aula 01: Conhecendo o Teclado & Localizando as Notas",
            "subtitle": "Como encontrar C, D, E, F, G, A, B sem se perder nas teclas brancas e pretas",
            "durationMinutes": 14,
            "youtubeUrl": "https://www.youtube.com/watch?v=J---aiyznGQ",
            "youtubeVideoId": "J---aiyznGQ",
            "pdfTitle": "Apostila Módulo 1 - Mapa Visual das Notas no Teclado.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Guia ilustrado colorido mostrando o padrão das 2 e 3 teclas pretas para achar a nota Dó (C) e as demais notas instantaneamente.",
            "description": "Nesta aula introdutória, você aprenderá a reconhecer a estrutura de oitavas do teclado, a posição correta das mãos para tocar nos cultos sem cansaço e o segredo infalível para identificar a nota Dó (C) rapidamente através das teclas pretas.",
            "chordsHighlight": [
              "C",
              "D",
              "E",
              "F",
              "G",
              "A",
              "B"
            ],
            "order": 1,
            "quiz": [
              {
                "id": "q_1_1_1",
                "question": "Como localizamos a nota Dó (C) no teclado?",
                "options": [
                  "É a tecla branca à esquerda do grupo de 2 teclas pretas",
                  "É a tecla preta do meio no grupo de 3 teclas pretas",
                  "É a tecla branca à direita do grupo de 3 teclas pretas",
                  "É qualquer tecla preta do teclado"
                ],
                "correctOptionIndex": 0,
                "explanation": "Exatamente! A nota Dó (C) fica sempre na tecla branca imediatamente à esquerda do grupo de duas teclas pretas."
              },
              {
                "id": "q_1_1_2",
                "question": "Qual é a ordem correta das 7 notas musicais naturais?",
                "options": [
                  "Dó, Ré, Mi, Fá, Sol, Lá, Si",
                  "Lá, Si, Dó, Ré, Mi, Fá, Sol",
                  "Dó, Ré, Fá, Mi, Sol, Lá, Si",
                  "Sol, Lá, Si, Dó, Ré, Mi, Fá"
                ],
                "correctOptionIndex": 0,
                "explanation": "Perfeito! A ordem natural padrão é Dó, Ré, Mi, Fá, Sol, Lá, Si."
              }
            ]
          },
          {
            "id": "les_1_2",
            "moduleId": "sub_mod_1",
            "title": "Aula 02: O Segredo das Teclas Pretas (Sustenidos & Bemóis)",
            "subtitle": "Dominando os acidentes musicais sem medo para tocar hinos de adoração",
            "durationMinutes": 18,
            "youtubeUrl": "https://www.youtube.com/watch?v=R9U6qMv17u8",
            "youtubeVideoId": "R9U6qMv17u8",
            "pdfTitle": "Ebook - Sustenidos e Bemois na Prática das Igrejas.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Tabela resumo contendo todas as notas pretas do teclado e seus respectivos nomes por enarmonia (sustenido/bemol).",
            "description": "Esqueça a confusão teórica. Nesta aula prática, você vai dominar de uma vez por todas o que são sustenidos (#) e bemóis (b) e como identificá-los visualmente em qualquer região do instrumento de forma instantânea.",
            "chordsHighlight": [
              "C#",
              "D#",
              "F#",
              "G#",
              "A#"
            ],
            "order": 2,
            "quiz": [
              {
                "id": "q_1_2_1",
                "question": "O que é enarmonia?",
                "options": [
                  "O nome dado a notas diferentes com o mesmo som, como Dó sustenido (C#) e Ré bemol (Db)",
                  "A desafinação proposital de um instrumento para causar efeito",
                  "Uma técnica de tocar com o pé esquerdo no pedal de sustentação",
                  "A transição rítmica entre compassos lentos e rápidos"
                ],
                "correctOptionIndex": 0,
                "explanation": "Ótimo trabalho! Enarmonia ocorre quando a mesma tecla (som) recebe dois nomes diferentes dependendo do contexto harmônico."
              }
            ],
            "interactiveActivity": {
              "enabled": true,
              "type": "single_note",
              "title": "Encontre o Fá Sustenido (F#)",
              "instructions": "Exercício Prático: Toque a primeira nota preta do grupo de 3 teclas pretas para soar o Fá Sustenido (F#4).",
              "targetNotes": [
                "F#4"
              ],
              "explanation": "O Fá Sustenido (F#) é o início do padrão de três teclas pretas, muito comum em louvores no tom de Sol Maior (G)."
            }
          },
          {
            "id": "les_1_3",
            "moduleId": "sub_mod_1",
            "title": "Aula 03: Postura Correta & Dedilhado Sem Travar",
            "subtitle": "Evitando dores nos cultos compridos e garantindo agilidade dos dedos",
            "durationMinutes": 20,
            "youtubeUrl": "https://www.youtube.com/watch?v=2v-p4MscV5c",
            "youtubeVideoId": "2v-p4MscV5c",
            "pdfTitle": "Guia Ilustrado - Ergonomia do Músico de Igreja.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Análise ilustrativa mostrando a altura correta do suporte de teclado, do banco e o ângulo exato dos cotovelos.",
            "description": "Prevenir lesões é fundamental. Descubra a postura de ombros, coluna e punhos recomendada por pianistas profissionais, além de exercícios fáceis de aquecimento para tocar por horas com total leveza.",
            "chordsHighlight": [
              "Exercício 1 a 5"
            ],
            "order": 3,
            "quiz": [
              {
                "id": "q_1_3_1",
                "question": "Como devem ficar os dedos ao tocar as teclas?",
                "options": [
                  "Levemente curvados, como se estivesse segurando uma pequena bola invisível",
                  "Totalmente esticados e rígidos para dar força",
                  "Sempre dobrados para trás em ângulo reto",
                  "Não há padrão, o importante é apenas apertar"
                ],
                "correctOptionIndex": 0,
                "explanation": "Isso! Os dedos curvados mantêm os tendões relaxados e proporcionam velocidade, precisão e evitam lesões graves."
              }
            ]
          }
        ]
      },
      {
        "id": "sub_mod_2",
        "title": "Módulo 2: Ritmo, Harmonia & Seu Primeiro Louvor",
        "description": "Como tocar compassos de 4 tempos de forma rítmica, montagem e encadeamento simples dos quatro principais acordes do louvor.",
        "order": 2,
        "lessons": [
          {
            "id": "les_2_1",
            "moduleId": "sub_mod_2",
            "title": "Aula 04: Seu Primeiro Acorde Maior (Tríades Descomplicadas)",
            "subtitle": "Dominando a fórmula mágica de contagem de semitons para montar qualquer acorde",
            "durationMinutes": 25,
            "youtubeUrl": "https://www.youtube.com/watch?v=F_fDOn1Z3vU",
            "youtubeVideoId": "F_fDOn1Z3vU",
            "pdfTitle": "Tabela Prática - Todas as Tríades Maiores no Teclado.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Tabela simplificada contendo os diagramas de teclas para os 12 acordes maiores naturais e acidentes.",
            "description": "Descubra como construir o acorde de Dó Maior (C) usando a fórmula universal das tríades (Fundamental, Terça e Quinta) de maneira visual e rápida, aplicando diretamente na prática.",
            "chordsHighlight": [
              "C",
              "E",
              "G"
            ],
            "order": 1,
            "quiz": [
              {
                "id": "q_2_1_1",
                "question": "Quais notas formam a tríade do acorde de Dó Maior (C)?",
                "options": [
                  "Dó, Mi e Sol (C, E, G)",
                  "Dó, Ré e Sol (C, D, G)",
                  "Dó, Fá e Lá (C, F, A)",
                  "Ré, Fá sustenido e Lá (D, F#, A)"
                ],
                "correctOptionIndex": 0,
                "explanation": "Correto! O acorde maior de Dó (C) é composto pelas notas fundamentais Dó (tônica), Mi (terça maior) e Sol (quinta justa)."
              }
            ],
            "interactiveActivity": {
              "enabled": true,
              "type": "chord",
              "title": "Monte o Acorde de Dó Maior (C)",
              "instructions": "Exercício Prático: Monte o acorde de Dó Maior tocando as teclas C4 (Dó), E4 (Mi) e G4 (Sol) juntas.",
              "targetNotes": [
                "C4",
                "E4",
                "G4"
              ],
              "explanation": "Parabéns! Você acabou de realizar o acorde de Dó Maior (C), a base fundamental de toda a harmonia cristã ocidental."
            }
          },
          {
            "id": "les_2_2",
            "moduleId": "sub_mod_2",
            "title": "Aula 05: Domando o Tempo (Ritmo 4/4 Básico de Culto)",
            "subtitle": "Mantendo a pulsação firme junto com a bateria e contra-baixo da igreja",
            "durationMinutes": 22,
            "youtubeUrl": "https://www.youtube.com/watch?v=A2gQ13Z6E4c",
            "youtubeVideoId": "A2gQ13Z6E4c",
            "pdfTitle": "Partituras de Ritmo - Guia Ritmico para Teclado Worship.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Visualização gráfica de marcações de tempo e exercícios com metrônomo de 60 a 90 BPM.",
            "description": "O maior defeito do tecladista iniciante é correr ou atrasar o andamento. Aprenda como sincronizar seu toque com a pulsação quaternária da bateria do ministério de louvor através de técnicas infalíveis de contagem mental.",
            "chordsHighlight": [
              "Compasso 4/4",
              "BPM 70"
            ],
            "order": 2,
            "quiz": [
              {
                "id": "q_2_2_1",
                "question": "Em um compasso 4/4 típico de louvor, quantos tempos temos por compasso?",
                "options": [
                  "4 tempos",
                  "3 tempos",
                  "2 tempos",
                  "6 tempos"
                ],
                "correctOptionIndex": 0,
                "explanation": "Isso mesmo! 4 tempos por compasso (1, 2, 3, 4)."
              }
            ],
            "interactiveActivity": {
              "enabled": true,
              "type": "chord",
              "title": "Monte o Acorde de Sol Maior (G)",
              "instructions": "Para marcar o tempo no louvor, monte o acorde de Sol Maior (G) selecionando as notas G (Sol), B (Si) e D (Ré).",
              "targetNotes": [
                "G4",
                "B4",
                "D5"
              ],
              "explanation": "Sol Maior (G) é a dominante na tonalidade de Dó Maior e gera a tensão necessária para resolver de volta no tom principal."
            }
          }
        ]
      },
      {
        "id": "sub_mod_3",
        "title": "Módulo 3: Inversões de Acordes & Fundo Musical",
        "description": "Tocando com suavidade, sem dar 'saltos' no teclado, e fazendo fundos musicais em momentos de pregação/oração.",
        "order": 3,
        "lessons": [
          {
            "id": "les_3_1",
            "moduleId": "sub_mod_3",
            "title": "Aula 06: Inversões de Acordes (Conectando os Sounds)",
            "subtitle": "Economizando movimento das mãos e criando conexões melódicas suaves",
            "durationMinutes": 28,
            "youtubeUrl": "https://www.youtube.com/watch?v=X8Xo3pIqQ9k",
            "youtubeVideoId": "X8Xo3pIqQ9k",
            "pdfTitle": "Tabela Completa de Inversoes de Acordes (1a e 2a Inversao).pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Guia prático para tocar C, G, Am e F sem mover a mão mais do que 2 centímetros no teclado.",
            "description": "Economizar movimento das mãos traz agilidade e melhora o som. Aprenda as inversões para tocar hinos sem pular de uma oitava para outra.",
            "chordsHighlight": [
              "C/E",
              "G/B",
              "Am",
              "F"
            ],
            "order": 1,
            "quiz": [
              {
                "id": "q_3_1_1",
                "question": "O que é a 1ª Inversão do acorde de Dó Maior (C)?",
                "options": [
                  "Colocar a nota Mi (E) como nota mais grave: E - G - C",
                  "Colocar a nota Sol (G) no grave: G - C - E",
                  "Tocar duas teclas pretas ao mesmo tempo",
                  "Tocar apenas as notas do tom de Ré"
                ],
                "correctOptionIndex": 0,
                "explanation": "Correto! Na 1ª inversão, a terça (E) fica na base (E - G - C)."
              }
            ],
            "interactiveActivity": {
              "enabled": true,
              "type": "scale",
              "title": "Toque a Escala Natural de Dó Maior (C)",
              "instructions": "Execução Prática: Toque em sequência cada uma das notas da escala de Dó Maior de Dó (C) até o próximo Dó (C5).",
              "targetNotes": [
                "C4",
                "D4",
                "E4",
                "F4",
                "G4",
                "A4",
                "B4",
                "C5"
              ],
              "explanation": "A escala natural de Dó Maior é a base de todo o estudo da harmonia funcional no teclado."
            }
          }
        ]
      }
    ]
  },
  {
    "id": "course_guitarra",
    "title": "Curso de Guitarra Worship",
    "description": "Aprenda a criar ambiência, usar efeitos de delay/reverb, acordes abertos e tocar guitarra no estilo worship cristão contemporâneo.",
    "level": "Intermediário",
    "order": 2,
    "colorPaletteId": "royal_amethyst",
    "isFree": false,
    "price": 97,
    "tagline": "Novidade • Guitarra Cristã",
    "category": "Worship Contemporâneo",
    "badgeText": "NOVO",
    "isOriginal": true,
    "coverImage": "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=600&auto=format&fit=crop&q=80",
    "backdropImage": "https://images.unsplash.com/photo-1445985960657-9a4810f0d21a?w=1200&auto=format&fit=crop&q=80",
    "lessons": [],
    "professorId": "usr_prof1",
    "professorName": "Prof. Davi Silva",
    "subModules": [
      {
        "id": "sub_mod_g1",
        "title": "Módulo 1: Fundamentos da Guitarra de Louvor",
        "description": "Afinador, escalas pentatônicas e tríades essenciais para o estilo worship.",
        "order": 1,
        "lessons": [
          {
            "id": "les_g_1",
            "moduleId": "sub_mod_g1",
            "title": "Aula 01: Ambiência Worship (Delay & Reverb)",
            "subtitle": "Dominando os pedais para criar aquele fundo suave e preencher o louvor",
            "durationMinutes": 15,
            "youtubeUrl": "https://www.youtube.com/watch?v=X8Xo3pIqQ9k",
            "youtubeVideoId": "X8Xo3pIqQ9k",
            "pdfTitle": "Guia de Ambiência e Setup de Pedais.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Passo a passo com configurações de tempo em colcheia pontuada e tamanhos de decaimento para reverbs.",
            "description": "Aprenda o segredo das texturas de fundo da guitarra worship contemporânea. Descubra como usar delays e reverbs combinados para preencher o ambiente sem atrapalhar a ministração principal do louvor.",
            "chordsHighlight": [
              "C",
              "Am7",
              "F2",
              "Gsus4"
            ],
            "order": 1,
            "quiz": [
              {
                "id": "q_g_1",
                "question": "Qual é a subdivisão de delay mais famosa no estilo worship?",
                "options": [
                  "Semínima simples",
                  "Colcheia pontuada (Dotted Eighth)",
                  "Colcheia simples",
                  "Fusa"
                ],
                "correctOptionIndex": 1,
                "explanation": "Correto! A colcheia pontuada (Dotted 8th) cria o ritmo flutuante característico que preenche os espaços vazios do arranjo."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "course_bateria",
    "title": "Bateria para o Louvor da Igreja",
    "description": "Desenvolva sua técnica rítmica focada na dinâmica do louvor congregacional, viradas musicais no tempo e condução do culto.",
    "level": "Iniciante",
    "order": 3,
    "colorPaletteId": "emerald_sanctuary",
    "isFree": true,
    "price": 0,
    "tagline": "Ritmo & Louvor Congregacional",
    "category": "Ministério de Louvor",
    "badgeText": "DESTAQUE",
    "isOriginal": true,
    "coverImage": "https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=600&auto=format&fit=crop&q=80",
    "backdropImage": "https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?w=1200&auto=format&fit=crop&q=80",
    "lessons": [],
    "professorId": "usr_prof1",
    "professorName": "Prof. Davi Silva",
    "subModules": [
      {
        "id": "sub_mod_b1",
        "title": "Módulo 1: Postura, Pegada & Pulsação",
        "description": "Como segurar as baquetas, afinação básica da bateria e controle de volume nos cultos.",
        "order": 1,
        "lessons": [
          {
            "id": "les_b_1",
            "moduleId": "sub_mod_b1",
            "title": "Aula 01: Dinâmica de Toque & Não Passar por Cima da Igreja",
            "subtitle": "O segredo para tocar firme sem deixar o som ensurdecedor no templo",
            "durationMinutes": 18,
            "youtubeUrl": "https://www.youtube.com/watch?v=A2gQ13Z6E4c",
            "youtubeVideoId": "A2gQ13Z6E4c",
            "pdfTitle": "Apostila de Rudimentos e Dinâmica para Bateristas de Igreja.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Exercícios com metrônomo para desenvolvimento de toque suave no chimbal e bumbo constante.",
            "description": "Entenda a função ministerial do baterista: dar sustentação e segurança rítmica para toda a congregação adorar sem ruídos excessivos.",
            "chordsHighlight": [
              "Compasso 4/4",
              "BPM 72"
            ],
            "order": 1,
            "quiz": [
              {
                "id": "q_b_1",
                "question": "Qual é o principal objetivo da dinâmica da bateria no louvor congregacional?",
                "options": [
                  "Acompanhar o clima do momento espiritual sem abafar os instrumentos e as vozes da igreja",
                  "Tocar o mais alto possível para animar a igreja",
                  "Fazer viradas rápidas a cada 2 compassos",
                  "Tocar sem seguir o metrônomo ou o dirigente"
                ],
                "correctOptionIndex": 0,
                "explanation": "Exato! A dinâmica serve para conduzir com sensibilidade e respeito ao momento de adoração."
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "course_vocal",
    "title": "Técnica Vocal & Backing Vocal no Louvor",
    "description": "Aprenda afinação, divisão de 1ª, 2ª e 3ª vozes, saúde vocal para ministros de louvor e técnicas de respiração diafragmática.",
    "level": "Iniciante",
    "order": 4,
    "colorPaletteId": "warm_sepia",
    "isFree": true,
    "price": 0,
    "tagline": "Vozes Ungidas • Harmonia Vocal",
    "category": "Louvor & Adoração",
    "badgeText": "POPULAR",
    "isOriginal": true,
    "coverImage": "https://images.unsplash.com/photo-1516280440503-6618a03f4aa1?w=600&auto=format&fit=crop&q=80",
    "backdropImage": "https://images.unsplash.com/photo-1516280440503-6618a03f4aa1?w=1200&auto=format&fit=crop&q=80",
    "lessons": [],
    "professorId": "usr_admin_main",
    "professorName": "Coordenação Geral de Ensino",
    "subModules": [
      {
        "id": "sub_mod_v1",
        "title": "Módulo 1: Afinação & Respiração Diafragmática",
        "description": "Controle do ar, apoio vocal e exercícios diários de aquecimento e desaquecimento.",
        "order": 1,
        "lessons": [
          {
            "id": "les_v_1",
            "moduleId": "sub_mod_v1",
            "title": "Aula 01: Aquecimento Vocal & Apoio Diafragmático",
            "subtitle": "Como cantar cultos inteiros sem rouquidão ou cansaço na garganta",
            "durationMinutes": 22,
            "youtubeUrl": "https://www.youtube.com/watch?v=J---aiyznGQ",
            "youtubeVideoId": "J---aiyznGQ",
            "pdfTitle": "Guia de Exercícios de Aquecimento Vocal.pdf",
            "pdfUrl": "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            "pdfSummary": "Vocalizes e escalas gravadas para praticar antes dos ensaios e cultos.",
            "description": "Descubra como projetar sua voz com clareza através do apoio diafragmático, mantendo a afinação estável nos hinos de adoração.",
            "chordsHighlight": [
              "Respiração",
              "Vocalizes"
            ],
            "order": 1,
            "quiz": [
              {
                "id": "q_v_1",
                "question": "Onde deve se concentrar o apoio do ar ao cantar?",
                "options": [
                  "Na região do diafragma e abdômen, mantendo os ombros e pescoço relaxados",
                  "Apenas na garganta e nas cordas vocais",
                  "Nos ombros levantados",
                  "Não há necessidade de apoio respiratório"
                ],
                "correctOptionIndex": 0,
                "explanation": "Perfeito! O apoio diafragmático protege as cordas vocais e dá potência e firmeza ao canto."
              }
            ]
          }
        ]
      }
    ]
  }
];

export const INITIAL_PASTOR_MESSAGE = "Paz do Senhor, alunos! Que Deus abençoe seus estudos no teclado para honra e glória d'Ele no louvor de nossa igreja.";

export const INITIAL_USERS: any[] = [
  {
    id: "admin",
    name: "Administrador do Sistema",
    email: "admin@musiflix.com",
    role: "admin",
    password: "admin"
  },
  {
    id: "prof_1",
    name: "Prof. Teclado",
    email: "prof@musiflix.com",
    role: "professor",
    password: "prof"
  },
  {
    id: "pastor_1",
    name: "Pr. Marcos",
    email: "pastor@musiflix.com",
    role: "pastor",
    password: "pastor"
  },
  {
    id: "aluno_1",
    name: "Aluno João",
    email: "aluno@musiflix.com",
    role: "aluno",
    password: "aluno"
  }
];

export const INITIAL_PASTOR_CODES: any[] = [];
