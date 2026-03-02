import React, { useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Code, FileJson, Play, Download, Copy, RefreshCw, AlertCircle, Eye, Zap, Brain } from 'lucide-react';

export default function App() {
  const [htmlInput, setHtmlInput] = useState<string>('');
  const [jsonInput, setJsonInput] = useState<string>('');
  const [generatedHtml, setGeneratedHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'code' | 'preview'>('preview');
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3-flash-preview');

  const handleGenerate = async () => {
    if (!htmlInput.trim() || !jsonInput.trim()) {
      setError('Por favor, forneça tanto o HTML de referência quanto o JSON de conteúdo.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedHtml('');
    setActiveTab('code'); // Show code tab during streaming so user sees progress

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      const prompt = `
Você é um desenvolvedor web especialista. Vou fornecer uma estrutura HTML de referência e um documento JSON contendo novo conteúdo.

Sua tarefa é gerar um novo documento HTML que utilize a estrutura do HTML de referência, mas preenchido com o conteúdo do documento JSON.

Crucialmente, analise o conteúdo em busca de quaisquer atividades que possam ser tornadas interativas (por exemplo, questionários, arrastar e soltar, flashcards, preencher lacunas, etc.). Se encontrar alguma, implemente a interatividade usando JavaScript e CSS.

Regras estritas:
1. Todo o CSS e JavaScript DEVE ser incorporado diretamente no único arquivo HTML (usando as tags <style> e <script>).
2. Não use arquivos externos para CSS ou JS.
3. Retorne APENAS o código HTML bruto. Não inclua formatação markdown como \`\`\`html ou \`\`\`. O resultado deve começar com <!DOCTYPE html> ou <html>.
4. Preste muita atenção na estrutura do código de referência.

HTML de Referência:
${htmlInput}

Conteúdo JSON:
${jsonInput}
`;

      const responseStream = await ai.models.generateContentStream({
        model: selectedModel,
        contents: prompt,
        config: {
          temperature: 0.2,
        }
      });

      let fullText = '';
      for await (const chunk of responseStream) {
        fullText += chunk.text;
        setGeneratedHtml(fullText);
      }

      // Remove markdown formatting if the model still includes it after streaming finishes
      let cleanResult = fullText.trim();
      if (cleanResult.startsWith('\`\`\`html')) {
        cleanResult = cleanResult.replace(/^\`\`\`html\n?/, '').replace(/\n?\`\`\`$/, '');
      } else if (cleanResult.startsWith('\`\`\`')) {
        cleanResult = cleanResult.replace(/^\`\`\`\n?/, '').replace(/\n?\`\`\`$/, '');
      }

      setGeneratedHtml(cleanResult.trim());
      setActiveTab('preview'); // Switch back to preview when done
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Ocorreu um erro ao gerar o HTML.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!generatedHtml) return;
    const blob = new Blob([generatedHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'atividade_interativa.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    if (!generatedHtml) return;
    navigator.clipboard.writeText(generatedHtml);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setter(event.target.result as string);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans flex flex-col">
      <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-xl font-semibold text-zinc-800 flex items-center gap-2">
            <Code className="w-6 h-6 text-indigo-600" />
            Gerador de Atividades Interativas
          </h1>
          <p className="text-sm text-zinc-500 mt-1">Injete conteúdo JSON em templates HTML e adicione interatividade.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center bg-zinc-100 p-1 rounded-lg border border-zinc-200">
            <button
              onClick={() => setSelectedModel('gemini-3-flash-preview')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${selectedModel === 'gemini-3-flash-preview' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
              title="Mais rápido, ideal para a maioria das tarefas"
            >
              <Zap className="w-4 h-4 text-amber-500" />
              Rápido
            </button>
            <button
              onClick={() => setSelectedModel('gemini-3.1-pro-preview')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${selectedModel === 'gemini-3.1-pro-preview' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
              title="Mais inteligente, ideal para lógicas complexas"
            >
              <Brain className="w-4 h-4 text-indigo-500" />
              Complexo
            </button>
          </div>
          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Play className="w-5 h-5" />
            )}
            {isLoading ? 'Gerando...' : 'Gerar HTML'}
          </button>
        </div>
      </header>

      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-[1600px] mx-auto w-full">
        {/* Left Column: Inputs */}
        <div className="flex flex-col gap-6">
          {/* HTML Input */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm flex flex-col h-[400px]">
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between bg-zinc-50 rounded-t-xl">
              <h2 className="font-medium flex items-center gap-2 text-zinc-700">
                <Code className="w-4 h-4" />
                HTML de Referência
              </h2>
              <label className="cursor-pointer text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-md transition-colors">
                Carregar Arquivo
                <input 
                  type="file" 
                  accept=".html,.htm" 
                  className="hidden" 
                  onChange={(e) => handleFileUpload(e, setHtmlInput)}
                />
              </label>
            </div>
            <textarea
              value={htmlInput}
              onChange={(e) => setHtmlInput(e.target.value)}
              placeholder="Cole seu código HTML aqui ou carregue um arquivo..."
              className="flex-1 p-4 w-full resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono text-sm text-zinc-700"
              spellCheck={false}
            />
          </div>

          {/* JSON Input */}
          <div className="bg-white rounded-xl border border-zinc-200 shadow-sm flex flex-col h-[400px]">
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between bg-zinc-50 rounded-t-xl">
              <h2 className="font-medium flex items-center gap-2 text-zinc-700">
                <FileJson className="w-4 h-4" />
                Conteúdo JSON
              </h2>
              <label className="cursor-pointer text-xs font-medium text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-md transition-colors">
                Carregar Arquivo
                <input 
                  type="file" 
                  accept=".json" 
                  className="hidden" 
                  onChange={(e) => handleFileUpload(e, setJsonInput)}
                />
              </label>
            </div>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder="Cole seu conteúdo JSON aqui ou carregue um arquivo..."
              className="flex-1 p-4 w-full resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono text-sm text-zinc-700"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Right Column: Output */}
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm flex flex-col h-[824px]">
          <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between bg-zinc-50 rounded-t-xl">
            <div className="flex items-center gap-1 bg-zinc-200/50 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'preview' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                <Eye className="w-4 h-4" />
                Visualização
              </button>
              <button
                onClick={() => setActiveTab('code')}
                className={`px-3 py-1.5 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'code' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'}`}
              >
                <Code className="w-4 h-4" />
                Código Fonte
              </button>
            </div>
            
            {generatedHtml && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="p-2 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200/50 rounded-md transition-colors"
                  title="Copiar Código"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-medium rounded-md transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Baixar HTML
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 relative bg-zinc-50/50">
            {error && (
              <div className="absolute top-4 left-4 right-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-3 z-10">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {!generatedHtml && !isLoading && !error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400 p-8 text-center">
                <Code className="w-12 h-12 mb-4 opacity-20" />
                <p className="text-lg font-medium text-zinc-500">Nenhum HTML gerado ainda</p>
                <p className="text-sm mt-2 max-w-md">Preencha o HTML de referência e o conteúdo JSON, depois clique em "Gerar HTML" para ver o resultado.</p>
              </div>
            )}

            {isLoading && !generatedHtml && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-20">
                <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
                <p className="text-zinc-600 font-medium">Iniciando geração...</p>
              </div>
            )}

            {generatedHtml && activeTab === 'code' && (
              <textarea
                readOnly
                value={generatedHtml}
                className="absolute inset-0 w-full h-full p-4 resize-none focus:outline-none font-mono text-sm text-zinc-700 bg-white"
                spellCheck={false}
              />
            )}

            {generatedHtml && activeTab === 'preview' && !isLoading && (
              <iframe
                srcDoc={generatedHtml}
                title="Preview"
                className="absolute inset-0 w-full h-full bg-white border-none"
                sandbox="allow-scripts allow-same-origin"
              />
            )}
            
            {generatedHtml && activeTab === 'preview' && isLoading && (
               <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-20">
                 <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
                 <p className="text-zinc-600 font-medium">Gerando código...</p>
                 <p className="text-sm text-zinc-500 mt-2">Acompanhe na aba "Código Fonte"</p>
               </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
