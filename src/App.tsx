import React, { useState, useRef, useEffect } from 'react';
import { 
  LayoutDashboard, Users, UserCog, FileCode, Terminal, 
  Plus, Trash2, Upload, Play, Check, AlertCircle, 
  ChevronRight, Copy, Save, Sparkles, Loader2, FileText,
  Settings, Library, FileJson, FileType, Import, ArrowRight,
  Maximize2, Minimize2, Wand2, ArrowDown, BrainCircuit, Paintbrush,
  Stethoscope, Tag, User, MessageSquare, ClipboardList, Database,
  X, Search, Eye, Filter, Smile, Download, Music, Image as ImageIcon, Layers
} from 'lucide-react';

// --- 全局常量 ---
const APP_VERSION = "v2.10.0 (Live Preview)";

// --- 预置真实数据 ---
const REAL_NANI_REF = `; 设置默认对话框
@printer wp
; 调用标题画面
@showUI S01Title
; ----------------
; 隐藏标题画面
@wait 1
@bgm S01T loop:false
@wait 3
@back gate id:park
@hideUI S01Title

yue: 老王好几天没跟我们出来玩了，他说游园会也不去了，怎么回事啊？
jian: 我也不知道，这样···我一会儿去看看他。

; --- 蓝医生小贴士示例 ---
@back blackboard
@char dr_lan.smile pos:50
dr_lan: 各位朋友，遇到这种情况不要忽视。
dr_lan: 突然的性格改变可能是阿尔茨海默病的早期症状。
dr_lan: 早发现，早干预，是最好的治疗。`;

const REAL_SCRIPT_CONTENT = `欢快的谈心
【故事梗概】 老王、大刘、建国、张热心四位病友相约在大刘家搓麻将。
...
【科普知识要点梳理】
1. 老年人突然性格改变、不爱社交，可能是认知症早期表现。
2. 家人应多关注长辈的情绪变化，不要以为只是"心情不好"。
3. 早期干预可以延缓病情发展。
...
【第一幕】
张热心家中好久没什么人气了。
大刘：喂，哪位啊？
张热心：我啊，你张姐。你们在干啥？
建国：老王今天手气不错啊！
[选项] A: 确实不错 B: 也就是运气好

; 边缘角色测试
strangerw: 借过一下。
熟食店老板: 今天的猪头肉刚出锅！
waiter: 您好，这是菜单。
`;

// 增加 tags 字段来区分用途：['Style'] 或 ['Char'] 或 ['Style', 'Char']
const DEMO_KNOWLEDGE_BASE = [
  { id: 'kb1', name: 'N01.nani (代码风格)', content: REAL_NANI_REF, type: 'nani', tags: ['Style'] },
  { id: 'kb2', name: 'Project_Settings.txt (项目设定)', content: '背景设定：现代都市，医院与公园。\n主要配色：暖色调。', type: 'txt', tags: ['Style', 'Char'] }
];

const DEMO_TARGET_SCRIPTS = [
  { 
    id: 'ts1', 
    name: '2 掌握自己的症状-林亨.txt', 
    content: REAL_SCRIPT_CONTENT 
  }
];

export default function App() {
  // --- 修复: 自动注入 Tailwind CSS ---
  useEffect(() => {
    if (!window.tailwind && !document.getElementById('tailwind-cdn')) {
      const script = document.createElement('script');
      script.id = 'tailwind-cdn';
      script.src = "https://cdn.tailwindcss.com";
      script.async = true;
      document.head.appendChild(script);
    }
    if (!window.mammoth && !document.getElementById('mammoth-cdn')) {
      const script = document.createElement('script');
      script.id = 'mammoth-cdn';
      script.src = "https://unpkg.com/mammoth@1.6.0/mammoth.browser.min.js";
      script.async = true;
      document.head.appendChild(script);
    }
    if (!(window as any).supabase && !document.getElementById('supabase-cdn')) {
      const script = document.createElement('script');
      script.id = 'supabase-cdn';
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.46.0/dist/supabase.min.js";
      script.async = true;
      document.head.appendChild(script);
    }
  }, []);

  // --- 全局状态 ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  
  // 1. 知识库
  const [knowledgeFiles, setKnowledgeFiles] = useState(DEMO_KNOWLEDGE_BASE);
  // 2. 目标剧本
  const [targetScripts, setTargetScripts] = useState(DEMO_TARGET_SCRIPTS);
  const [activeScriptId, setActiveScriptId] = useState('ts1');
  const [scriptHtmlPreview, setScriptHtmlPreview] = useState({});
  
  // Ref
  const knowledgeInputRef = useRef(null);
  const scriptInputRef = useRef(null);
  const logsEndRef = useRef(null); 
  const previewScrollRef = useRef(null);

  // 3. 角色库 & 详情视图状态
  const [characterDB, setCharacterDB] = useState([]);
  const [selectedCharacter, setSelectedCharacter] = useState(null); 
  
  // 4. 选角 & 标准化
  const [castingStep, setCastingStep] = useState(1); 
  const [standardizedScript, setStandardizedScript] = useState(''); 
  const [castingMap, setCastingMap] = useState({}); 
  
  // 5. 生成结果
  const [generatedCode, setGeneratedCode] = useState('');
  
  // 6. 日志
  const [logs, setLogs] = useState([]);
  const [geminiKey, setGeminiKey] = useState('');
  const [selectedModel, setSelectedModel] = useState((import.meta as any).env?.VITE_GEMINI_MODEL || 'gemini-1.5-flash');
  const [availableModels, setAvailableModels] = useState([] as any[]);

  // --- 辅助函数 ---
  useEffect(() => {
    if (activeTab === 'console') {
      logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, activeTab]);

  useEffect(() => {
    if (previewScrollRef.current) {
      previewScrollRef.current.scrollTop = previewScrollRef.current.scrollHeight;
    }
  }, [generatedCode]);

  useEffect(() => {
    try {
      const k = localStorage.getItem('nani_runtime_gemini_key');
      if (k) setGeminiKey(k);
      const m = localStorage.getItem('nani_model');
      if (m) setSelectedModel(m);
      const envKey = (import.meta as any).env?.VITE_GOOGLE_API_KEY || (window as any).GOOGLE_API_KEY || '';
      if (envKey) setGeminiKey(envKey);
    } catch {}
  }, []);

  useEffect(() => {
    const key = (import.meta as any).env?.VITE_GOOGLE_API_KEY || geminiKey || (window as any).GOOGLE_API_KEY || '';
    if (key) detectGeminiModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geminiKey]);

  const createLog = (task, systemPrompt, taskInstruction, inputData) => {
    const id = Date.now();
    setLogs(prev => [{
      id,
      time: new Date().toLocaleTimeString(),
      task,
      systemPrompt,
      taskInstruction,
      inputData,
      result: '',
      status: 'pending',
      expanded: false
    }, ...prev]);
    return id;
  };

  const updateLog = (id, result, status) => {
    setLogs(prev => prev.map(log => 
      log.id === id 
        ? { ...log, result: typeof result === 'string' ? result : JSON.stringify(result, null, 2), status, expanded: status === 'error' } 
        : log
    ));
  };

  const toggleLog = (id) => {
    setLogs(prev => prev.map(log => log.id === id ? { ...log, expanded: !log.expanded } : log));
  };

  const ensureArray = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') return val.split(/[,，]/).map(s => s.trim()).filter(Boolean);
    return [];
  };

  const sanitizeHtml = (html) => {
    return String(html || '')
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '');
  };

  const htmlToText = (html) => {
    return sanitizeHtml(html).replace(/<[^>]+>/g, ' ').replace(/\s{2,}/g, ' ').trim();
  };

  const getSupabaseClient = () => {
    const url = (import.meta as any).env?.VITE_SUPABASE_URL || (window as any).SUPABASE_URL;
    const key = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || (window as any).SUPABASE_ANON_KEY;
    const supabaseLib = (window as any).supabase;
    if (url && key && supabaseLib && typeof supabaseLib.createClient === 'function') {
      return supabaseLib.createClient(url, key);
    }
    return null;
  };

  const toggleFileTag = (fileId, tag) => {
    setKnowledgeFiles(prev => prev.map(f => {
      if (f.id !== fileId) return f;
      const newTags = f.tags.includes(tag) 
        ? f.tags.filter(t => t !== tag)
        : [...f.tags, tag];
      return { ...f, tags: newTags };
    }));
  };

  // --- 增强版复制功能 ---
  const handleCopyCode = () => {
    if (!generatedCode) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(generatedCode)
        .then(() => alert("代码已复制到剪贴板！"))
        .catch(err => fallbackCopyText(generatedCode));
    } else {
      fallbackCopyText(generatedCode);
    }
  };

  const fallbackCopyText = (text) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      const successful = document.execCommand('copy');
      if (successful) alert("代码已复制到剪贴板！");
      else alert("复制失败，请手动选择复制。");
    } catch (err) {
      console.error('Fallback: Oops, unable to copy', err);
      alert("复制失败，请手动选择复制。");
    }
    document.body.removeChild(textArea);
  };

  // --- 下载功能 ---
  const handleDownloadCode = () => {
    if (!generatedCode) return;
    const blob = new Blob([generatedCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `script_${Date.now()}.nani`; 
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // --- Gemini API 调用 ---
  const callGemini = async (taskName, taskInstruction, dataInput, systemPrompt = "", jsonMode = false) => {
    setLoading(true);
    const logId = createLog(taskName, systemPrompt, taskInstruction, dataInput);
    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemPrompt, taskInstruction, dataInput, jsonMode })
      });
      const data = await response.json();
      if (!response.ok) {
        const msg = data?.error || JSON.stringify(data);
        throw new Error(`HTTP ${response.status}: ${msg}`);
      }
      if (jsonMode) {
        updateLog(logId, JSON.stringify(data.json ?? data.text ?? ''), 'success');
        return data.json ?? null;
      } else {
        updateLog(logId, String(data.text ?? ''), 'success');
        return String(data.text ?? '');
      }
    } catch (error) {
      const msg = String((error as any)?.message || error);
      console.error('AI Error:', error);
      updateLog(logId, `ERROR: ${msg}`, 'error');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const detectGeminiModels = async () => {
    const apiKey = geminiKey || (import.meta as any).env?.VITE_GOOGLE_API_KEY || (window as any).GOOGLE_API_KEY || "";
    if (!apiKey) return;
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
      const data = await res.json();
      const models = (data.models || []).filter((m: any) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'));
      const names = models.map((m: any) => String(m.name || '').replace('models/', ''));
      if (names.length) {
        setAvailableModels(names);
        const preferred = names.find(n => /gemini-3.*pro/i.test(n))
          || names.find(n => /gemini-3/i.test(n))
          || names.find(n => /gemini-2\.5.*pro/i.test(n))
          || names[0];
        if (preferred && preferred !== selectedModel) {
          setSelectedModel(preferred);
          try { localStorage.setItem('nani_model', preferred); } catch {}
        }
      }
    } catch {}
  };

  useEffect(() => {
    try {
      const k = localStorage.getItem('nani_knowledge_files');
      const s = localStorage.getItem('nani_target_scripts');
      const h = localStorage.getItem('nani_script_html_preview');
      if (k) setKnowledgeFiles(JSON.parse(k));
      if (s) {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTargetScripts(parsed);
          setActiveScriptId(parsed[parsed.length - 1].id);
        }
      }
      if (h) {
        const parsedH = JSON.parse(h);
        if (parsedH && typeof parsedH === 'object') setScriptHtmlPreview(parsedH);
      }
    } catch {}
  }, []);

  useEffect(() => {
    (async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return;
      try {
        const { data: kf } = await supabase.from('knowledge_files').select('*').order('created_at', { ascending: true });
        const { data: ts } = await supabase.from('target_scripts').select('*').order('created_at', { ascending: true });
        const { data: sp } = await supabase.from('script_previews').select('*');
        if (Array.isArray(kf) && kf.length) setKnowledgeFiles(kf.map((f) => ({ id: String(f.id), name: f.name, content: f.content || '', type: f.type || 'txt', tags: Array.isArray(f.tags) ? f.tags : [] })));
        if (Array.isArray(ts) && ts.length) { setTargetScripts(ts.map((t) => ({ id: String(t.id), name: t.name, content: t.content || '' }))); setActiveScriptId(String(ts[ts.length - 1].id)); }
        if (Array.isArray(sp) && sp.length) {
          const htmlMap = {} as any;
          sp.forEach((p: any) => { htmlMap[String(p.script_id)] = p.html || ''; });
          setScriptHtmlPreview(htmlMap);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    try { localStorage.setItem('nani_knowledge_files', JSON.stringify(knowledgeFiles)); } catch {}
    (async () => {
      const supabase = getSupabaseClient(); if (!supabase) return;
      try { await supabase.from('knowledge_files').upsert(knowledgeFiles, { onConflict: 'id' }); } catch {}
    })();
  }, [knowledgeFiles]);

  useEffect(() => {
    try { localStorage.setItem('nani_target_scripts', JSON.stringify(targetScripts)); } catch {}
    (async () => {
      const supabase = getSupabaseClient(); if (!supabase) return;
      try { await supabase.from('target_scripts').upsert(targetScripts, { onConflict: 'id' }); } catch {}
    })();
  }, [targetScripts]);

  useEffect(() => {
    try { localStorage.setItem('nani_script_html_preview', JSON.stringify(scriptHtmlPreview)); } catch {}
    (async () => {
      const supabase = getSupabaseClient(); if (!supabase) return;
      try {
        const rows = Object.entries(scriptHtmlPreview).map(([script_id, html]) => ({ script_id, html }));
        if (rows.length) await supabase.from('script_previews').upsert(rows, { onConflict: 'script_id' });
      } catch {}
    })();
  }, [scriptHtmlPreview]);

  // --- 业务逻辑 ---

  const analyzeCharacters = async () => {
    const charFiles = knowledgeFiles.filter(f => f.tags.includes('Char'));
    if (charFiles.length === 0) {
      alert("请先在【项目知识库】中至少标记一个文件为 'Char' (角色参考)！");
      return;
    }

    const inputData = charFiles.map(f => `文件名：${f.name}\n内容：\n${f.content}`).join('\n---\n');
    const systemPrompt = "你是一个代码静态分析工具与文学侧写专家的结合体。";
    const taskInstruction = `
    请对【输入数据】执行全量扫描，构建详细的角色索引表。
    
    【步骤一：穷尽式扫描】
    1. 提取所有在 \`ID: 对话\` 结构中出现的 ID。
    2. 即使是边缘角色（如 strangerw, waiter, shop_owner）也必须提取，不可遗漏。

    【步骤二：深度侧写】
    对于每个角色，分析：
    1. **Traits**: 基于台词推断的具体性格标签（如[职业化, 冷淡]）（只能中文）。
    2. **Description**: 包含身份、说话风格、剧情功能的详细描述（只能中文）。

    【输出格式】：
    JSON 数组: [{id, name, role, type, traits, description}]
    
    【格式要求 - STRICT】
    - 仅返回纯 JSON；禁止任何说明文字、前后缀或 Markdown 代码块
    - 严禁以下前缀或开场白：'好'、"好的，选角导演已就位"、'分'、"分析开始。正在以代码"
    - 若无法生成有效结果，请返回空对象数组 []
    `;

    const res = await callGemini("全库角色深度侧写", taskInstruction, inputData, systemPrompt, true);
    
    if (res && Array.isArray(res)) {
      const sanitizedDB = res.map(char => ({
        ...char,
        traits: ensureArray(char.traits),
        name: typeof char.name === 'object' ? JSON.stringify(char.name) : String(char.name || 'Unknown'),
        id: String(char.id || 'unknown'),
        role: String(char.role || ''),
        description: String(char.description || '')
      }));
      setCharacterDB(sanitizedDB);
      setActiveTab('characters');
    }
  };

  const standardizeScriptStructure = async () => {
    const currentScript = targetScripts.find(s => s.id === activeScriptId);
    if (!currentScript) return;
    const inputData = `--- 原始剧本 ---\n${currentScript.content}`;
    const systemPrompt = "你是一位专业的剧本编辑。";
    
    const taskInstruction = `
    请将【原始剧本】清洗并标准化。
    
    【清洗规则 - 关键】：
    1. **删除元数据**：删除剧本开头或中间的【时间】、【地点】、【人物列表】、【故事梗概】等非对话内容。我们不需要这些元数据出现在正文中。
    2. **场景标记**：如果遇到"场景：xxx"或"地点：xxx"，请将其转换为 \`[Scene: xxx]\` 格式，不要保留原文。
    
    【格式化规则】：
    1. 所有的对话必须格式化为 "角色名: 对话内容"。
    2. 保留【科普知识要点】，这对后续很重要。
    3. 选项标记为 [选项] A: ...
    4. 纯文本输出，不包含代码。
    `;
    const res = await callGemini("剧本结构标准化", taskInstruction, inputData, systemPrompt);
    if (res) {
      setStandardizedScript(res);
      setCastingStep(2);
    }
  };

  const autoAssignRoles = async () => {
    if (!standardizedScript) return;
    const dbContext = JSON.stringify(characterDB.map(c => ({ id: c.id, name: c.name, desc: c.description, traits: c.traits })));
    const inputData = `--- 待分配剧本截取 ---\n${standardizedScript.substring(0, 4000)}...\n--- 演员数据库 ---\n${dbContext}`;
    const systemPrompt = "你是一名经验丰富的【选角导演】。";
    const taskInstruction = `
    你的任务是阅读剧本，先【智能提取】所有真实的角色名，然后将它们分配给【现有演员库】中的 ID。

    ★★★ 第一步：智能提取角色 (Extraction - CRITICAL) ★★★
    1. **严格识别对话行**：只提取符合 \`Name: Content\` (名字: 对话内容) 格式的行中冒号**左侧**的词。
    2. **排除非角色干扰项**：绝对排除 "[选项]", "A:", "B:", "时间", "场景", "旁白", "[Scene]" 等。
    3. **拆分列表**：如果写着"人物：琴姐、悦姐"，请识别出"琴姐"和"悦姐"是两个角色。

    ★★★ 第二步：智能分配 (Casting) ★★★
    1. **忽略名字字面联系**：剧本里的名字（如"琴姐"）只是代号。
    2. **功能与性格匹配 (CRITICAL)**：
       - 【医生】角色 -> **务必**分配给医生类型的 ID (例如 'dr_lan', 'dr_liu')。**禁止**将普通市民分配给医生。
       - 【患者/家属/普通人】 -> 分配给普通角色类型的 ID。
    3. **输出结果**：JSON 对象 { "剧本原名": "数据库角色ID" }。旁白映射为 "Printer"。
    
    【格式要求 - STRICT】
    - 仅返回纯 JSON；禁止任何说明文字、前后缀或 Markdown 代码块
    - 严禁以下前缀或开场白：'好'、"好的，选角导演已就位"、'分'、"分析开始。正在以代码"
    - 若无法生成有效结果，请返回 {}
    `;
    const res = await callGemini("智能角色分配", taskInstruction, inputData, systemPrompt, true);
    if (res) {
      setCastingMap(res);
    }
  };

  const generateStyleProfile = async () => {
    const styleFiles = knowledgeFiles.filter(f => f.tags.includes('Style'));
    if (styleFiles.length === 0) {
      alert("请先在【项目知识库】中至少标记一个文件为 'Style' (风格参考)！");
      return null;
    }

    const inputData = styleFiles.map(f => `【${f.name}】\n${f.content.substring(0, 3000)}`).join('\n\n');
    const systemPrompt = "你是一位技术美术 (TA)，负责从旧代码中反向工程出项目模版。";
    
    const taskInstruction = `
    分析【输入数据】，提取核心逻辑信息：
    1. **ASSET_POOLS**: 背景 ID、BGM ID。
    2. **BLUE_DOCTOR_TIPS**: 科普环节通常使用哪个背景 ID 和医生角色 ID？
    3. **EXPRESSION_DATABASE**: 扫描每个角色 ID 用过的表情后缀 (如 yue: [.smile, .angry])。
    `;

    return await callGemini("提取表情库与资产列表", taskInstruction, inputData, systemPrompt);
  };

  // --- 5. 最终生成 ---
  const generateScript = async () => {
    const styleProfile = await generateStyleProfile();
    if (!styleProfile) return;

    const styleFiles = knowledgeFiles.filter(f => f.tags.includes('Style'));
    const referenceCode = styleFiles.map(f => `--- REFERENCE FILE: ${f.name} (SYNTAX BIBLE) ---\n${f.content}`).join('\n\n');

    const mappingStr = JSON.stringify(castingMap);
    const actorRef = JSON.stringify(characterDB.map(c => ({ id: c.id, name: c.name, role: c.role })));
    
    const inputData = `
    --- 标准化剧本 (Content) ---
    ${standardizedScript}
    
    --- 角色映射表 (Rules) ---
    ${mappingStr}

    --- 演员官方名录 (Name Truth) ---
    ${actorRef}
    
    --- 资产与表情库 (Assets) ---
    ${styleProfile}

    --- 原始参考代码 (SYNTAX BIBLE - 必须严格模仿此格式) ---
    ${referenceCode}
    `;

    const systemPrompt = "你是一位精通 Naninovel 的高级程序员。你**必须**严格模仿【原始参考代码】的语法格式，禁止创造任何新语法。";

    const taskInstruction = `
    请生成最终的 Naninovel 脚本代码 (.nani)。
    
    【★★★ 核心任务 0：清洗与转化 (CRITICAL) ★★★】
    1. **元数据拦截（Metadata Block）**：
       - **绝对禁止**将剧本开头或中间的【时间】、【地点】、【人物】、【故事梗概】、[Scene: xxx] 等元数据文本输出为旁白。
       - ❌ 错误：Printer: 【时间】下午
       - ❌ 错误：Printer: [Scene: 小区]
       - ✅ 正确：(识别到地点变化，转化为 @back 指令)
    2. **场景转化 (Scene Conversion)**：
       - 遇到 [Scene: xxx] 或 【地点】描述时，从【资产与表情库】中查找最接近的背景 ID，插入 \`@back id:xxx\` 指令。
       - 如果找不到合适的背景，**直接忽略该行**，不要把它写成对话。

    【核心任务 1：结构复刻】
    - 直接复制参考代码中的 Header (开头) 和 Footer (结尾) 逻辑，只替换中间的剧情。
    
    【核心任务 2：深度文本一致性】
    - 根据映射表替换角色 ID。
    - **中文名校对**：查阅【演员官方名录】，确保称呼正确（禁止音译）。
    
    【核心任务 3：智能表情演出】
    - 根据对话情绪，从库中选择 \`@char name.expression\`。
    
    【核心任务 4：功能模块】
    - 生成蓝医生小贴士。
    - [选项] -> @choice。
    `;

    const res = await callGemini("最终代码生成", taskInstruction, inputData, systemPrompt);
    if (res) {
      setGeneratedCode(res);
    }
  };

  // --- 解析预览 (状态记忆 + Printer 识别) ---
  const parseScriptForPreview = (code) => {
    if (!code) return [];
    
    // 状态存储：记住每个角色当前的表情
    const charStates = {};

    return code.split('\n').map((line, index) => {
      line = line.trim();
      if (!line || line.startsWith(';')) return null;
      
      // 1. 选项 @choice
      if (line.startsWith('@choice')) {
        const match = line.match(/@choice\s+"?([^"]+)"?/);
        return match ? { type: 'choice', text: match[1], key: index } : { type: 'choice', text: '选项分支', key: index };
      }

      // 2. 指令处理
      // 2.1 捕获 @char 更新表情状态
      if (line.startsWith('@char')) {
        // @char id.expression ...
        const parts = line.split(' ');
        if (parts.length > 1) {
           const def = parts[1]; // id.expression
           const [id, expr] = def.split('.');
           if (id) {
             charStates[id] = expr || null; // 更新该角色的表情状态
           }
        }
        // @char 本身不在预览中渲染为对话
        return null; 
      }

      // 2.2 场景
      if (line.startsWith('@back')) {
        const idMatch = line.match(/id:(\w+)/) || line.match(/@back\s+(\w+)/);
        const bgId = idMatch ? idMatch[1] : 'Unknown';
        return { type: 'scene', text: `场景切换: ${bgId}`, icon: ImageIcon, key: index };
      }
      if (line.startsWith('@showUI')) {
        return { type: 'event', text: `UI 显示: ${line.replace('@showUI', '').trim()}`, icon: Layers, key: index };
      }
      if (line.startsWith('@bgm')) {
        return { type: 'event', text: `播放音乐: ${line.replace('@bgm', '').trim()}`, icon: Music, key: index };
      }

      // 过滤其他指令
      if (line.startsWith('@')) return null;

      // 3. 对话解析 (支持 name.expression: text 和 stateful lookup)
      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        let namePart = line.substring(0, colonIndex).trim();
        const text = line.substring(colonIndex + 1).trim();
        
        if (text.includes('id:') || namePart.includes('=')) return null;

        let id = namePart;
        let expression = null;

        if (namePart.includes('.')) {
          // 如果行内显式指定了表情 (yue.angry: xxx)，优先使用并更新状态
          const parts = namePart.split('.');
          id = parts[0];
          expression = parts[1];
          charStates[id] = expression; 
        } else {
          // 否则使用当前状态
          expression = charStates[id] || null;
        }

        // 特殊处理 Printer / printer -> 旁白
        if (id.toLowerCase() === 'printer') {
           return { type: 'narration', text: text, key: index };
        }

        return { type: 'dialogue', id: id, expression, text, key: index };
      } 
      
      // 4. 纯文本行 -> 旁白
      return { type: 'narration', text: line, key: index };
    }).filter(Boolean);
  };

  const previewLines = parseScriptForPreview(generatedCode);

  // --- 渲染组件 ---

  const renderSidebar = () => (
    <div className="w-64 bg-slate-900 text-slate-300 flex flex-col h-full shrink-0">
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center gap-2 text-white mb-1">
          <Sparkles className="w-6 h-6 text-cyan-400" />
          <h1 className="font-bold text-lg tracking-wider">NaniMaster</h1>
        </div>
        <p className="text-xs text-slate-500">{APP_VERSION}</p>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        <NavButton id="dashboard" icon={LayoutDashboard} label="项目知识库" active={activeTab} set={setActiveTab} />
        <NavButton id="characters" icon={Users} label="AI 角色分析" active={activeTab} set={setActiveTab} />
        <NavButton id="casting" icon={UserCog} label="智能选角分配" active={activeTab} set={setActiveTab} />
        <NavButton id="generation" icon={FileCode} label="AI 脚本生成" active={activeTab} set={setActiveTab} />
        <NavButton id="console" icon={Terminal} label="AI 中控台" active={activeTab} set={setActiveTab} pendingCount={logs.filter(l => l.status === 'pending').length} />
      </nav>
      <div className="p-4 mt-auto">
         <div className="flex items-center gap-2 text-xs text-slate-500">
            <div className={`w-2 h-2 rounded-full ${loading ? 'bg-cyan-500 animate-pulse' : 'bg-green-500'}`} />
            System Status: {loading ? 'Running Task...' : 'Idle'}
         </div>
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div className="flex h-full gap-6">
       <div className="w-1/3 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <h2 className="font-semibold text-slate-700 flex items-center gap-2"><Library className="w-4 h-4" /> 项目知识库</h2>
          <div className="flex gap-1">
             <input type="file" multiple ref={knowledgeInputRef} className="hidden" accept=".nani,.txt,.md,.json,.js" onChange={(e) => {
                 Array.from(e.target.files).forEach(file => {
                   const reader = new FileReader();
                   reader.onload = (ev) => setKnowledgeFiles(prev => [...prev, { 
                     id: Date.now() + Math.random(), 
                     name: file.name, 
                     content: ev.target.result, 
                     type: file.name.split('.').pop(),
                     tags: ['Style', 'Char'] 
                   }]);
                   reader.readAsText(file);
                 });
                 e.target.value = null;
            }} />
            <button onClick={() => knowledgeInputRef.current?.click()} className="flex items-center gap-1 text-xs bg-slate-200 hover:bg-slate-300 text-slate-700 px-2 py-1.5 rounded"><Upload className="w-3 h-3" /> 上传</button>
          </div>
        </div>
        <div className="p-4 flex-1 overflow-y-auto space-y-3">
            {knowledgeFiles.map(file => (
              <div key={file.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2 overflow-hidden">
                     <FileCode className="w-4 h-4 text-cyan-600 shrink-0" />
                     <span className="font-medium text-sm text-slate-700 truncate" title={file.name}>{file.name}</span>
                  </div>
                  <button onClick={() => setKnowledgeFiles(prev => prev.filter(f => f.id !== file.id))}><Trash2 className="w-4 h-4 text-slate-400 hover:text-red-500" /></button>
                </div>
                <div className="flex gap-2 text-[10px]">
                   <button 
                     onClick={() => toggleFileTag(file.id, 'Char')}
                     className={`px-2 py-0.5 rounded border transition-colors ${file.tags.includes('Char') ? 'bg-indigo-100 text-indigo-600 border-indigo-200 font-medium' : 'bg-white text-slate-400 border-slate-200'}`}
                   >
                     角色参考
                   </button>
                   <button 
                     onClick={() => toggleFileTag(file.id, 'Style')}
                     className={`px-2 py-0.5 rounded border transition-colors ${file.tags.includes('Style') ? 'bg-cyan-100 text-cyan-600 border-cyan-200 font-medium' : 'bg-white text-slate-400 border-slate-200'}`}
                   >
                     风格参考
                   </button>
                </div>
              </div>
            ))}
        </div>
      </div>
      <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h2 className="font-semibold text-slate-700 flex items-center gap-2"><FileText className="w-4 h-4" /> 医生故事脚本</h2>
            <select className="text-sm border border-slate-300 rounded px-2 py-1" value={activeScriptId} onChange={(e) => setActiveScriptId(e.target.value)}>
              {targetScripts.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <input type="file" multiple ref={scriptInputRef} className="hidden" accept=".txt,.md,.docx" onChange={(e) => {
                Array.from(e.target.files).forEach(file => {
                  const newId = Date.now().toString();
                  const lower = file.name.toLowerCase();
                  if (lower.endsWith('.docx')) {
                    const reader = new FileReader();
                    reader.onload = async (ev) => {
                      try {
                        const arrayBuffer = ev.target.result;
                        if (window.mammoth && window.mammoth.convertToHtml) {
                          const res = await window.mammoth.convertToHtml({ arrayBuffer });
                          const html = sanitizeHtml(res.value || '');
                          const text = htmlToText(html);
                          setTargetScripts(prev => [...prev, { id: newId, name: file.name, content: text }]);
                          setScriptHtmlPreview(prev => ({ ...prev, [newId]: html }));
                          setActiveScriptId(newId);
                        } else {
                          const fallbackReader = new FileReader();
                          fallbackReader.onload = (te) => {
                            const txt = String(te.target.result || '');
                            setTargetScripts(prev => [...prev, { id: newId, name: file.name, content: txt }]);
                            setActiveScriptId(newId);
                          };
                          fallbackReader.readAsText(file);
                        }
                      } catch {
                        const textReader = new FileReader();
                        textReader.onload = (te) => {
                          const txt = String(te.target.result || '');
                          setTargetScripts(prev => [...prev, { id: newId, name: file.name, content: txt }]);
                          setActiveScriptId(newId);
                        };
                        textReader.readAsText(file);
                      }
                    };
                    reader.readAsArrayBuffer(file);
                  } else {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const txt = String(ev.target.result || '');
                      setTargetScripts(prev => [...prev, { id: newId, name: file.name, content: txt }]);
                      setActiveScriptId(newId);
                    };
                    reader.readAsText(file);
                  }
                });
                e.target.value = null;
            }} />
            <button onClick={() => scriptInputRef.current?.click()} className="bg-white border border-slate-300 text-slate-700 px-3 py-1.5 rounded text-xs">导入剧本</button>
          </div>
        </div>
        <textarea className="flex-1 w-full p-8 resize-none focus:outline-none text-slate-700 leading-relaxed font-sans text-base" value={targetScripts.find(s => s.id === activeScriptId)?.content || ''} onChange={(e) => { const val = e.target.value; setTargetScripts(prev => prev.map(s => s.id === activeScriptId ? {...s, content: val} : s)); }} placeholder="在此处粘贴剧本内容..." />
        {scriptHtmlPreview[activeScriptId] && (
          <div className="border-t border-slate-200">
            <div className="p-3 text-xs text-slate-500 flex items-center gap-2"><Eye className="w-3 h-3" /> Word 文档预览</div>
            <div className="p-4 max-h-64 overflow-y-auto bg-white border-t border-slate-100" dangerouslySetInnerHTML={{ __html: scriptHtmlPreview[activeScriptId] }} />
          </div>
        )}
      </div>
    </div>
  );

  const renderCharacterAnalysis = () => (
    <div className="flex flex-col h-full overflow-hidden relative">
      <div className="flex justify-between items-center mb-6 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">演员数据库</h2>
          <p className="text-slate-500 text-sm">仅分析带有 <span className="bg-indigo-100 text-indigo-600 px-1 rounded text-xs">角色参考</span> 标签的文件</p>
        </div>
        <button onClick={analyzeCharacters} disabled={loading} className="bg-cyan-600 text-white px-6 py-2.5 rounded-lg hover:bg-cyan-700 flex items-center gap-2">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 执行全量分析</button>
      </div>
      
      <div className="flex-1 overflow-y-auto min-h-0 pr-2">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
          {characterDB.map((char, idx) => (
            <div 
              key={idx} 
              onClick={() => setSelectedCharacter(char)}
              className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col group hover:shadow-md transition-all h-full cursor-pointer hover:border-cyan-300"
            >
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-start">
                <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-md ${char.type === 'NPC' ? 'bg-slate-400' : 'bg-gradient-to-br from-cyan-400 to-blue-500 shadow-cyan-200'}`}>
                      {char.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-slate-800 flex items-center gap-2">
                        {char.name} 
                        {char.type === 'NPC' && <span className="text-[10px] bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded font-normal">NPC</span>}
                      </h3>
                      <code className="text-xs text-cyan-600 font-mono bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-100">{char.id}</code>
                    </div>
                </div>
                <Eye className="w-4 h-4 text-slate-300 group-hover:text-cyan-500" />
              </div>
              <div className="p-4 flex-1 flex flex-col gap-2">
                <div className="flex flex-wrap gap-1">
                    {ensureArray(char.traits).slice(0, 3).map((trait, tIdx) => (
                      <span key={tIdx} className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-600 border border-indigo-100">
                        {trait}
                      </span>
                    ))}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mt-1">
                  {char.description || "暂无描述"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* 详情 Modal */}
      {selectedCharacter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={() => setSelectedCharacter(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="relative h-32 bg-gradient-to-r from-cyan-500 to-blue-600">
               <button onClick={() => setSelectedCharacter(null)} className="absolute top-4 right-4 bg-black/20 hover:bg-black/40 text-white rounded-full p-1 transition-colors"><X className="w-5 h-5"/></button>
               <div className="absolute -bottom-10 left-8 flex items-end">
                  <div className="w-24 h-24 bg-white rounded-3xl p-1 shadow-lg">
                    <div className="w-full h-full bg-slate-100 rounded-2xl flex items-center justify-center text-4xl font-bold text-slate-400">
                      {selectedCharacter.name.charAt(0)}
                    </div>
                  </div>
               </div>
            </div>
            <div className="pt-12 px-8 pb-8">
               <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                      {selectedCharacter.name}
                      <span className="text-sm font-normal text-slate-500 bg-slate-100 px-2 py-1 rounded-full">{selectedCharacter.role || "未定义角色"}</span>
                    </h2>
                    <div className="flex items-center gap-2 mt-1">
                       <code className="text-sm font-mono text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-100">{selectedCharacter.id}</code>
                    </div>
                  </div>
               </div>
               <div className="space-y-6">
                 <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1"><Tag className="w-3 h-3"/> 性格标签</h4>
                    <div className="flex flex-wrap gap-2">
                      {ensureArray(selectedCharacter.traits).map((t, i) => (
                        <span key={i} className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg text-sm border border-indigo-100 font-medium">{t}</span>
                      ))}
                    </div>
                 </div>
                 <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1"><FileText className="w-3 h-3"/> 详细设定</h4>
                    <div className="bg-slate-50 p-4 rounded-xl text-slate-700 text-sm leading-relaxed border border-slate-100 whitespace-pre-wrap">
                      {selectedCharacter.description}
                    </div>
                 </div>
               </div>
               <div className="mt-8 flex justify-end">
                  <button onClick={() => setSelectedCharacter(null)} className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors">关闭</button>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderCasting = () => {
    return (
      <div className="flex flex-col h-full gap-4">
        {/* ... Casting Steps UI ... */}
        <div className="flex items-center justify-center gap-4 py-2">
           <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${castingStep === 1 ? 'bg-cyan-600 text-white' : 'bg-white text-slate-500 border'}`}>
             <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs">1</span>
             剧本结构标准化
           </div>
           <ArrowRight className="w-4 h-4 text-slate-300" />
           <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${castingStep === 2 ? 'bg-cyan-600 text-white' : 'bg-white text-slate-500 border'}`}>
             <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${castingStep === 2 ? 'bg-white/20' : 'bg-slate-200'}`}>2</span>
             智能角色分配
           </div>
        </div>

        {castingStep === 1 && (
          <div className="flex-1 flex gap-6 overflow-hidden">
            <div className="w-1/2 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200">
              <div className="p-4 border-b border-slate-100 font-medium text-slate-700 flex justify-between items-center"><span>原始医生剧本</span><span className="text-xs bg-slate-100 px-2 py-1 rounded">Read Only</span></div>
              <div className="flex-1 p-6 overflow-y-auto text-slate-500 whitespace-pre-wrap leading-relaxed text-sm">{targetScripts.find(s => s.id === activeScriptId)?.content || "请先在知识库页面选择剧本"}</div>
            </div>
            <div className="flex flex-col justify-center gap-4">
               <button onClick={standardizeScriptStructure} disabled={loading} className="bg-cyan-600 text-white w-12 h-12 rounded-full flex items-center justify-center shadow-lg hover:bg-cyan-700 hover:scale-110 transition-all disabled:opacity-50 disabled:scale-100" title="点击开始标准化转换">
                 {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Wand2 className="w-6 h-6" />}
               </button>
            </div>
            <div className="w-1/2 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200 relative overflow-hidden">
               <div className="absolute inset-0 flex items-center justify-center pointer-events-none">{!standardizedScript && !loading && <div className="text-slate-400 text-sm">点击中间按钮开始格式标准化</div>}</div>
               <div className="p-4 border-b border-slate-100 font-medium text-slate-700 flex justify-between items-center"><span>AI 标准化后剧本</span>{standardizedScript && <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded flex items-center gap-1"><Check className="w-3 h-3"/> 已完成</span>}</div>
               <textarea value={standardizedScript} onChange={(e) => setStandardizedScript(e.target.value)} className="flex-1 p-6 resize-none focus:outline-none text-slate-800 whitespace-pre-wrap leading-relaxed text-sm" placeholder="等待生成..." />
               {standardizedScript && (<div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end"><button onClick={() => setCastingStep(2)} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2">下一步：分配角色 <ArrowRight className="w-4 h-4" /></button></div>)}
            </div>
          </div>
        )}

        {castingStep === 2 && (
          <div className="flex-1 flex gap-6 overflow-hidden">
             <div className="w-1/3 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200">
               <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center"><h3 className="font-medium text-slate-700">标准化剧本预览</h3><button onClick={() => setCastingStep(1)} className="text-xs text-slate-400 hover:text-slate-600">返回修改</button></div>
               <div className="flex-1 p-4 overflow-y-auto text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{standardizedScript}</div>
             </div>
             <div className="flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-slate-200">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                   <h3 className="font-medium text-slate-700">智能角色映射</h3>
                   <button onClick={autoAssignRoles} disabled={loading} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 hover:bg-indigo-700 disabled:opacity-50">
                     {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />} AI 自动分配角色
                   </button>
                </div>
                <div className="flex-1 p-6 overflow-y-auto">
                   {Object.keys(castingMap).length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-slate-400"><UserCog className="w-12 h-12 mb-4 opacity-20" /><p>点击右上角按钮，AI 将深度分析人设进行匹配</p></div>
                   ) : (
                     <div className="space-y-3">
                       <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-lg text-xs text-indigo-700 mb-4 flex items-center gap-2">
                         <BrainCircuit className="w-4 h-4" />
                         AI 提示：角色 ID 映射已开启。生成脚本时，左侧的原剧本名字将**强制**替换为右侧选中的 ID。
                       </div>
                       {Object.entries(castingMap).map(([scriptName, actorId], idx) => (
                         <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                            <div className="flex items-center gap-3">
                               <div className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center font-bold text-slate-500">{scriptName.charAt(0)}</div>
                               <div><div className="text-sm font-bold text-slate-700">{scriptName}</div><div className="text-xs text-slate-400">剧本角色</div></div>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-300" />
                            <div className="flex items-center gap-2">
                               <div className={`w-2 h-2 rounded-full ${actorId ? 'bg-green-500' : 'bg-red-500'}`} />
                               <select className="bg-white border border-slate-300 text-sm rounded-lg px-3 py-2 outline-none focus:border-indigo-500 min-w-[160px]" value={actorId || ''} onChange={(e) => setCastingMap(prev => ({...prev, [scriptName]: e.target.value}))}>
                                 <option value="">未分配 (NULL)</option>
                                 <option value="Printer">-- 旁白 (Printer) --</option>
                                 {characterDB.map(c => (<option key={c.id} value={c.id}>{c.name} ({c.id})</option>))}
                               </select>
                            </div>
                         </div>
                       ))}
                       <div className="mt-8 flex justify-center"><button onClick={() => setActiveTab('generation')} className="bg-slate-900 text-white px-8 py-3 rounded-xl font-medium shadow-lg hover:bg-slate-800 hover:scale-105 transition-all flex items-center gap-2">分配完成，前往生成 <ChevronRight className="w-4 h-4" /></button></div>
                     </div>
                   )}
                </div>
             </div>
          </div>
        )}
      </div>
    );
  };

  const renderConsole = () => (
    <div className="flex flex-col h-full bg-slate-50 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <h3 className="font-bold text-slate-700 flex items-center gap-2"><Terminal className="w-5 h-5" /> AI 任务日志 (AI Console)</h3>
        <div className="flex items-center gap-3">
          <button onClick={() => setLogs([])} className="text-xs text-slate-400 hover:text-red-500">清空日志</button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {logs.length === 0 && <div className="text-center py-20 text-slate-400">暂无任务记录</div>}
        {logs.map(log => (
          <div key={log.id} className={`bg-white rounded-xl border ${log.status === 'pending' ? 'border-cyan-200 shadow-cyan-100 shadow-md' : 'border-slate-200'} shadow-sm overflow-hidden transition-all`}>
            <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50" onClick={() => toggleLog(log.id)}>
              <div className="flex items-center gap-3">
                 {log.status === 'pending' ? (
                   <div className="p-2 rounded-lg bg-cyan-100 text-cyan-600 animate-pulse"><Loader2 className="w-4 h-4 animate-spin" /></div>
                 ) : (
                   <div className={`p-2 rounded-lg ${log.status === 'error' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                     {log.status === 'error' ? <AlertCircle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                   </div>
                 )}
                 <div>
                   <div className="font-bold text-slate-800 text-sm flex items-center gap-2">
                     {log.task}
                     {log.status === 'pending' && <span className="text-[10px] bg-cyan-50 text-cyan-600 px-1.5 py-0.5 rounded-full border border-cyan-100">正在处理...</span>}
                   </div>
                   <div className="text-xs text-slate-400">{log.time}</div>
                 </div>
              </div>
              {log.expanded ? <Minimize2 className="w-4 h-4 text-slate-400" /> : <Maximize2 className="w-4 h-4 text-slate-400" />}
            </div>
            {log.expanded && (
              <div className="border-t border-slate-100 p-4 bg-slate-50/50 space-y-4 text-xs font-mono animate-fadeIn">
                <div><div className="font-bold text-slate-500 mb-1 flex items-center gap-1"><Settings className="w-3 h-3"/> System Persona (人设)</div><div className="bg-white p-3 rounded border border-slate-200 text-slate-600 whitespace-pre-wrap">{log.systemPrompt}</div></div>
                <div><div className="font-bold text-blue-500 mb-1 flex items-center gap-1"><ClipboardList className="w-3 h-3"/> Task Instructions (任务指令)</div><div className="bg-blue-50/50 p-3 rounded border border-blue-100 text-slate-700 whitespace-pre-wrap">{log.taskInstruction}</div></div>
                <div><div className="font-bold text-indigo-500 mb-1 flex items-center gap-1"><Database className="w-3 h-3"/> Input Data (输入数据)</div><div className="bg-indigo-50/50 p-3 rounded border border-indigo-100 text-slate-700 whitespace-pre-wrap max-h-40 overflow-y-auto">{log.inputData}</div></div>
                <div>
                   <div className="font-bold text-green-600 mb-1 flex items-center gap-1"><Sparkles className="w-3 h-3"/> AI Output (输出结果)</div>
                   {log.status === 'pending' ? <div className="bg-slate-100 p-4 rounded border border-slate-200 text-slate-400 flex items-center gap-2"><span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span><span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></span><span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></span>等待生成结果...</div> : <div className="bg-green-50/50 p-3 rounded border border-green-100 text-slate-800 whitespace-pre-wrap">{log.result}</div>}
                </div>
              </div>
            )}
          </div>
        ))}
        <div ref={logsEndRef} />
      </div>
    </div>
  );

  const renderGeneration = () => (
    <div className="flex flex-col h-full">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
           <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${Object.keys(castingMap).length > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              <span className={`w-2 h-2 rounded-full ${Object.keys(castingMap).length > 0 ? 'bg-green-500' : 'bg-red-500'}`} />
              {Object.keys(castingMap).length > 0 ? '选角已就绪' : '未进行选角'}
           </div>
           <button onClick={generateScript} disabled={loading || Object.keys(castingMap).length === 0} className="bg-indigo-600 text-white px-5 py-2 rounded-lg hover:bg-indigo-700 flex items-center gap-2 disabled:opacity-50">
             {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />} 生成代码
           </button>
           {loading && <span className="text-xs text-slate-400 animate-pulse flex items-center gap-1"><Paintbrush className="w-3 h-3"/> AI 正在提取风格档案并生成代码...</span>}
        </div>
        <div className="flex items-center gap-2">
          {generatedCode && <button onClick={handleCopyCode} className="text-slate-500 hover:text-indigo-600 flex items-center gap-1 text-sm bg-slate-100 px-3 py-1.5 rounded transition-colors"><Copy className="w-4 h-4" /> 复制</button>}
          {generatedCode && <button onClick={handleDownloadCode} className="text-white hover:text-indigo-100 flex items-center gap-1 text-sm bg-green-600 hover:bg-green-700 px-3 py-1.5 rounded transition-colors shadow-sm"><Download className="w-4 h-4" /> 下载</button>}
        </div>
      </div>
      <div className="flex-1 flex gap-6 overflow-hidden">
        <div className="w-1/2 bg-[#1e1e1e] rounded-xl overflow-hidden flex flex-col shadow-inner">
           <textarea readOnly value={generatedCode} className="flex-1 w-full bg-transparent text-slate-300 font-mono text-sm p-4 resize-none focus:outline-none leading-6" placeholder="// 点击上方按钮，AI 将先分析项目风格，提取骨架并生成代码..." />
        </div>
        
        {/* 右侧预览区 (增强版) */}
        <div className="w-1/2 bg-slate-100 rounded-xl overflow-hidden flex flex-col border border-slate-200 relative">
          <div className="absolute top-0 inset-x-0 bg-white/80 backdrop-blur-sm border-b border-slate-200 p-2 z-10 flex justify-between items-center px-4">
            <span className="text-xs font-bold text-slate-500 flex items-center gap-1"><Play className="w-3 h-3" /> 脚本预览 (Visual Preview)</span>
            <div className="flex gap-1">
               <div className="w-2 h-2 rounded-full bg-red-400"/>
               <div className="w-2 h-2 rounded-full bg-yellow-400"/>
               <div className="w-2 h-2 rounded-full bg-green-400"/>
            </div>
          </div>
          <div ref={previewScrollRef} className="flex-1 p-6 overflow-y-auto space-y-4 pt-12 bg-slate-50">
             {previewLines.length > 0 ? (
                previewLines.map((line, i) => {
                  // 在渲染循环内部进行中文名查找
                  const charDef = characterDB.find(c => c.id === line.id);
                  const displayName = charDef ? charDef.name : line.id; // 找到则显示中文名，否则显示ID

                  return (
                  <div key={line.key} className="flex flex-col animate-in slide-in-from-bottom-2 duration-300">
                     {line.type === 'dialogue' ? (
                       <div className="flex gap-3">
                         <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 shrink-0 border border-indigo-200 shadow-sm relative">
                           {displayName.substring(0,2).toUpperCase()}
                         </div>
                         <div className="flex flex-col items-start max-w-[85%]">
                            <div className="flex items-center gap-2 mb-1">
                               <span className="text-[10px] text-slate-400 ml-1">{displayName}</span>
                               {line.expression && (
                                 <span className="text-[9px] bg-yellow-100 text-yellow-700 px-1.5 rounded-full flex items-center gap-0.5 border border-yellow-200">
                                   <Smile className="w-2 h-2" /> {line.expression}
                                 </span>
                               )}
                            </div>
                            <div className="bg-white px-4 py-2.5 rounded-2xl rounded-tl-none border border-slate-200 shadow-sm text-sm text-slate-700 leading-relaxed">
                               {line.text}
                            </div>
                         </div>
                       </div>
                     ) : line.type === 'choice' ? (
                       <div className="flex justify-center my-2">
                          <button className="bg-white hover:bg-indigo-50 text-indigo-600 text-sm py-2 px-6 rounded-lg shadow-sm border border-indigo-200 font-medium transition-all w-full max-w-xs flex items-center justify-center gap-2">
                             <div className="w-1.5 h-1.5 rounded-full bg-indigo-400"></div>
                             {line.text}
                          </button>
                       </div>
                     ) : line.type === 'scene' ? (
                        <div className="flex justify-center my-4">
                           <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-200/50 px-3 py-1 rounded-full border border-slate-300/50">
                              <ImageIcon className="w-3 h-3" /> {line.text}
                           </div>
                        </div>
                     ) : line.type === 'event' ? (
                        <div className="flex justify-center my-2 opacity-60 hover:opacity-100 transition-opacity">
                           <div className="flex items-center gap-2 text-[10px] text-slate-400 border-b border-slate-200 pb-0.5">
                              <line.icon className="w-3 h-3" /> {line.text}
                           </div>
                        </div>
                     ) : (
                       /* 旁白样式优化 */
                       <div className="flex justify-center my-2">
                          <div className="bg-slate-200/50 text-slate-500 text-xs py-1 px-3 rounded-full border border-slate-200/50 italic">
                             {line.text}
                          </div>
                       </div>
                     )}
                  </div>
                )})
             ) : (
               <div className="h-full flex flex-col items-center justify-center text-slate-300">
                 <Stethoscope className="w-12 h-12 mb-3 opacity-20" />
                 <p className="text-sm">暂无预览内容</p>
                 <p className="text-xs mt-1">生成代码后将自动显示对话气泡</p>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-800 overflow-hidden">
      {renderSidebar()}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 h-16 px-6 flex items-center justify-between shrink-0 z-10">
          <h2 className="text-lg font-semibold text-slate-700">
            {activeTab === 'dashboard' && '项目知识库'}
            {activeTab === 'characters' && '角色分析中心'}
            {activeTab === 'casting' && '智能选角工作台'}
            {activeTab === 'generation' && '脚本生成实验室'}
            {activeTab === 'console' && 'AI 调试终端'}
          </h2>
        </header>
        <div className="flex-1 p-6 overflow-hidden">
           {activeTab === 'dashboard' && renderDashboard()}
           {activeTab === 'characters' && renderCharacterAnalysis()}
           {activeTab === 'casting' && renderCasting()}
           {activeTab === 'generation' && renderGeneration()}
           {activeTab === 'console' && renderConsole()}
        </div>
      </main>
    </div>
  );
}

function NavButton({ id, icon: Icon, label, active, set, pendingCount }) {
  const isActive = active === id;
  return (
    <button onClick={() => set(id)} className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm transition-all duration-200 ${isActive ? 'bg-cyan-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
      <div className="flex items-center gap-3">
        <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
        <span>{label}</span>
      </div>
      {pendingCount > 0 && (
         <div className="flex items-center gap-1">
           <Loader2 className="w-3 h-3 animate-spin text-cyan-400" />
           <span className="text-[10px] bg-cyan-900 text-cyan-200 px-1.5 rounded-full">{pendingCount}</span>
         </div>
      )}
    </button>
  );
}
