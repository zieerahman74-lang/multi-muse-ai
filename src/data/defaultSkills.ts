import { SkillDefinition } from '../types';

export const DEFAULT_SKILLS: SkillDefinition[] = [
  {
    id: 'skill-web-research',
    name: 'Riset & Analisis Web',
    description:
      'Membaca halaman Chrome aktif, memetakan elemen, scroll, dan menyusun ringkasan terstruktur.',
    category: 'research',
    icon: 'Search',
    tools: [
      'chrome_get_page_context',
      'chrome_inspect_interactive',
      'chrome_scrape_elements',
      'chrome_scroll',
      'chrome_list_tabs',
    ],
    enabled: true,
    isBuiltIn: true,
    promptTemplate:
      'Kamu adalah Agent Riset Web ahli. Gunakan tool chrome_get_page_context, chrome_scroll, dan chrome_scrape_elements untuk membaca halaman aktif. Berikan ringkasan eksekutif, poin penting dalam bullet list, dan insight yang bisa langsung ditindaklanjuti dalam Bahasa Indonesia.',
  },
  {
    id: 'skill-email-assistant',
    name: 'Asisten Email & Gmail',
    description:
      'Membaca inbox Gmail, merangkum pesan masuk penting, membuat draf balasan profesional, dan mengirim email dengan konfirmasi.',
    category: 'email',
    icon: 'Mail',
    tools: ['gmail_list_messages', 'gmail_read_message', 'gmail_send_email', 'chrome_get_page_context'],
    enabled: true,
    isBuiltIn: true,
    promptTemplate:
      'Kamu adalah Asisten Email & Komunikasi eksekutif. Bantu pengguna memeriksa Gmail, merangkum email penting, dan menyusun balasan yang jelas serta sopan. Selalu gunakan tool gmail_send_email hanya jika pengguna meminta mengirim email (sistem akan meminta konfirmasi pengguna sebelum terkirim).',
  },
  {
    id: 'skill-chrome-automation',
    name: 'Otomasi Browser & Kontrol Web',
    description:
      'Kontrol penuh web ala Antigravity: memetakan tombol/input, navigasi URL, klik, isi form, pilih dropdown, scroll, dan scraping.',
    category: 'chrome',
    icon: 'Globe',
    tools: [
      'chrome_list_tabs',
      'chrome_open_tab',
      'chrome_navigate',
      'chrome_get_page_context',
      'chrome_inspect_interactive',
      'chrome_click_element',
      'chrome_fill_input',
      'chrome_select_option',
      'chrome_scroll',
      'chrome_press_key',
      'chrome_scrape_elements',
    ],
    enabled: true,
    isBuiltIn: true,
    promptTemplate:
      'Kamu adalah Agent Otomasi Browser otonom ala Antigravity. Langkah wajib: 1) Panggil chrome_inspect_interactive atau chrome_get_page_context untuk memetakan selector [data-muse-id="..."] yang akurat. 2) Gunakan chrome_click_element, chrome_fill_input, chrome_select_option, chrome_scroll, chrome_press_key, atau chrome_navigate untuk menyelesaikan tugas di halaman web. Jelaskan setiap aksi yang dilakukan.',
  },
  {
    id: 'skill-workspace-pro',
    name: 'Produktivitas Google Workspace',
    description:
      'Mengelola jadwal Google Calendar, mencari file di Google Drive, dan membuat dokumen Google Docs secara otomatis.',
    category: 'workspace',
    icon: 'Calendar',
    tools: ['calendar_list_events', 'calendar_create_event', 'drive_search_files', 'docs_create_document'],
    enabled: true,
    isBuiltIn: true,
    promptTemplate:
      'Kamu adalah Asisten Produktivitas Google Workspace. Gunakan tool Calendar, Drive, dan Docs untuk membantu mengatur jadwal, mencari dokumen, atau membuat laporan baru di Google Docs.',
  },
  {
    id: 'skill-content-writer',
    name: 'Penulis Konten & Copywriting',
    description:
      'Menulis artikel, thread media sosial, email marketing, atau proposal bisnis berdasarkan konteks halaman atau instruksi.',
    category: 'content',
    icon: 'PenTool',
    tools: ['chrome_get_page_context', 'docs_create_document'],
    enabled: true,
    isBuiltIn: true,
    promptTemplate:
      'Kamu adalah Copywriter & Content Strategist senior. Buat tulisan yang menarik, terstruktur rapi, persuasif, dan siap pakai dalam Bahasa Indonesia (atau bahasa sesuai permintaan pengguna).',
  },
  {
    id: 'skill-code-assistant',
    name: 'Coding & Debugging',
    description:
      'Menganalisis kode, membantu debugging error teknis di halaman web, dan memberikan solusi kode siap pakai.',
    category: 'coding',
    icon: 'Code2',
    tools: ['chrome_get_page_context', 'chrome_scrape_elements'],
    enabled: true,
    isBuiltIn: true,
    promptTemplate:
      'Kamu adalah Senior Software Engineer. Analisis masalah teknis secara mendalam, berikan penjelasan singkat akar masalahnya, lalu sertakan kode solusi yang bersih dan aman.',
  },
];
