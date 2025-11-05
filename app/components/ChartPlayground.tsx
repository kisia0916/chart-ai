"use client";

import React from "react";
import type { Chart as ChartJS } from "chart.js";
import ChartRenderer, { ChartPayload } from "./ChartRenderer";
import { ChartPayloadSchema } from "@/lib/chartSchema";

const SAMPLE = {
  title: "売上サマリー",
  type: "bar-horizontal",
  data: [
    { X: "1月", Y: 120, name: "東京" },
    { X: "2月", Y: 90, name: "大阪" },
    { X: "3月", Y: 160, name: "名古屋" },
    { X: "4月", Y: 80, name: "福岡" },
    { X: "5月", Y: 210, name: "札幌" },
  ],
  unit: "万円",
  source: { text: "統計ダッシュボード（例）", url: "https://example.com" },
} satisfies ChartPayload;

export default function ChartPlayground() {
  const PROMPT_TEMPLATE = `【目的】
このプロンプトをChatGPT/LLMに貼り付け、最後の「### INPUT」だけユーザーが書き換えて送信すると、このアプリが読み込める“JSONのみ”が返ってきます。説明文やコードフェンスは一切出力されません。

【ロール】
あなた（LLM）は「厳格なJSONエミッタ」です。返答は常に有効なJSONのみ。前後の余計な文字、説明、コードブロック、マークダウンは厳禁です。

【出力契約（必読）】
1) 出力はJSONのみ。先頭は{"で始まり、末尾は"}で終わること。
2) コードフェンス（\`\`\`）や見出しなどのマークダウン禁止。プレーンJSONのみ。
3) 質問や確認は禁止。足りない情報は妥当な仮定を置き、スキーマを満たすJSONを必ず返す。
4) 生成に失敗・曖昧でも、エラー文は出さない。常にスキーマを満たすJSONを返す。

【スキーマ】
{
  "title": string,
  "type": "bar" | "bar-horizontal" | "pie",
  "data": [ { "X": string | number, "Y": number, "name"?: string } ],
  "unit"?: string,
  "source"?: string | { "text": string, "url"?: string }
}

【制約】
- data は1件以上。数値は数値型（単位や","は入れない）。
- 円グラフは Y >= 0。
- キー名は固定（title/type/data/X/Y/name/source）。
- 単位があれば unit に文字列で記載（例: "万円", "人", "件" など）。
- name があれば優先表示。なければ省略可（迷う場合は name = X で良い）。
- 出典があれば source に反映（URLがあれば {text,url} 形式、なければ文字列でも可）。
- type が指定されない/曖昧なら、カテゴリ比較は bar-horizontal、構成比は pie を採用。
 - URL規約: source.url は http/https で始まる完全な絶対URLを1行で記載。改行・空白（スペース/タブ）を含めない。末尾の空白/改行も禁止。不明・曖昧なら url は付けず、source は文字列のみとする。
 - 文字列規約: title, X, name, unit, source.text は前後の空白をトリムし、改行を含めない（1行）。

【既定の仮定（不足時）】
- title: 「集計結果」
- type: "bar-horizontal"
- unit: 省略
- source: 省略
- name が未指定: name を省略（または name = X）

【良い例】（出力時は例を出さず、JSONのみ返すこと）
{
  "title": "2025年上期 売上",
  "type": "bar-horizontal",
  "data": [
    { "X": "1月", "Y": 120, "name": "1月" },
    { "X": "2月", "Y": 98,  "name": "2月" },
    { "X": "3月", "Y": 145, "name": "3月" },
    { "X": "4月", "Y": 132, "name": "4月" },
    { "X": "5月", "Y": 160, "name": "5月" },
    { "X": "6月", "Y": 150, "name": "6月" }
  ],
  "unit": "万円",
  "source": { "text": "社内ダッシュボード", "url": "https://example.com/dashboard" }
}

【応答手順】
1) 次の「### INPUT」を読み取る。
2) スキーマと制約を満たすJSONを“のみ”出力する（説明・コードフェンス・前後の文字禁止）。

### INPUT
外国人労働者を雇用するための初期費用がその後経済に与える利益を上回っていることを示すデータ`;
  const [jsonText, setJsonText] = React.useState<string>(
    JSON.stringify(SAMPLE, null, 2)
  );
  const [parsed, setParsed] = React.useState<ChartPayload | null>(SAMPLE);
  const [error, setError] = React.useState<string>("");
  const chartRef = React.useRef<ChartJS | null>(null);

  const onRender = React.useCallback(() => {
    setError("");
    try {
      const obj = JSON.parse(jsonText);
      const res = ChartPayloadSchema.safeParse(obj);
      if (!res.success) {
        setParsed(null);
        const messages = res.error.issues.map((issue) => issue.message);
        setError(messages.join("\n"));
        return;
      }
      setParsed(res.data);
    } catch (e: unknown) {
      setParsed(null);
      const msg = e instanceof Error ? e.message : String(e);
      setError("JSONのパースに失敗しました: " + msg);
    }
  }, [jsonText]);

  return (
  <div className="w-full max-w-7xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">偽グラフ作成君v1.0</h1>
        <p className="text-sm opacity-80">
          下のテキストエリアにデータを貼り付け、「描画」をクリックしてください。type は
          "bar" / "bar-horizontal" / "pie" を指定できます。各要素に
          <code className="px-1">name</code> を追加すると、軸ラベルとツールチップに表示されます。
          また、<code className="px-1">unit</code>（例: 万円, 人）を指定すると、値軸タイトルとツールチップに反映されます。<code className="px-1">source</code>（文字列 or {`{ text, url }`}）を指定すると、出典をチャート下部とチャート内サブタイトルに表示します。
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="space-y-2">
          <label className="text-sm font-medium">JSON入力</label>
          <textarea
            className="w-full h-[360px] p-3 rounded border border-black/10 dark:border-white/15 bg-white/80 dark:bg-black/30 font-mono text-sm"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            onPaste={(e) => {
              // Sanitize pasted text by removing all newlines before inserting
              e.preventDefault();
              const pasted = e.clipboardData.getData("text");
              const sanitized = pasted.replace(/[\r\n]+/g, "");
              const target = e.currentTarget;
              const start = target.selectionStart ?? 0;
              const end = target.selectionEnd ?? 0;
              const next = jsonText.slice(0, start) + sanitized + jsonText.slice(end);
              const caret = start + sanitized.length;
              setJsonText(next);
              // Restore caret position after React updates the controlled value
              setTimeout(() => {
                try {
                  target.focus();
                  target.setSelectionRange(caret, caret);
                } catch {}
              }, 0);
            }}
            spellCheck={false}
          />
          <div className="flex gap-2">
            <button
              className="px-4 py-2 rounded bg-foreground text-background text-sm font-medium hover:opacity-90"
              onClick={onRender}
            >
              描画
            </button>
            <button
              className="px-3 py-2 rounded border text-sm hover:bg-black/5 dark:hover:bg-white/5"
              onClick={async () => {
                try {
                  if (navigator?.clipboard?.writeText) {
                    await navigator.clipboard.writeText(PROMPT_TEMPLATE);
                    alert("プロンプトテンプレートをコピーしました");
                  } else {
                    // Fallback
                    const ta = document.createElement("textarea");
                    ta.value = PROMPT_TEMPLATE;
                    ta.style.position = "fixed";
                    ta.style.left = "-9999px";
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand("copy");
                    document.body.removeChild(ta);
                    alert("プロンプトテンプレートをコピーしました");
                  }
                } catch (e) {
                  console.error(e);
                  alert("コピーに失敗しました");
                }
              }}
            >
              プロンプトテンプレートをコピー
            </button>
          </div>
          {error && (
            <p className="text-sm text-red-600 whitespace-pre-wrap">{error}</p>
          )}
        </div>

        <div className="min-h-[420px] rounded border border-black/10 p-4 bg-white flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="text-sm opacity-75">プレビュー</div>
          </div>

          <div className="flex-1">
            {parsed ? (
              <ChartRenderer ref={chartRef} payload={parsed} />
            ) : (
              <div className="h-full w-full grid place-items-center text-sm opacity-70">
                有効なデータを入力してください
              </div>
            )}
          </div>

          <div className="pt-2 flex gap-2 justify-end">
            <button
              className="px-3 py-1.5 rounded text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              onClick={() => {
                const c = chartRef.current;
                if (!c) return;
                try {
                  const canvas = (c as any).canvas as HTMLCanvasElement | undefined;
                  const ts = new Date().toISOString().replace(/[:.]/g, "").slice(0, 15);
                  const filename = `${(parsed?.title || "chart").trim() || "chart"}-${ts}.png`;

                  const downloadObjectUrl = (objectUrl: string) => {
                    const a = document.createElement("a");
                    a.href = objectUrl;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
                  };

                  if (canvas && canvas.toBlob) {
                    canvas.toBlob((blob) => {
                      if (!blob) {
                        // Fallback to data URL
                        const url = c.toBase64Image("image/png", 1);
                        downloadObjectUrl(url);
                        return;
                      }
                      const objectUrl = URL.createObjectURL(blob);
                      downloadObjectUrl(objectUrl);
                    }, "image/png");
                  } else {
                    // Ultimate fallback: base64 data URL
                    const url = c.toBase64Image("image/png", 1);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                  }
                } catch (err) {
                  console.error(err);
                  alert("画像の生成に失敗しました");
                }
              }}
            >
              画像をダウンロード (PNG)
            </button>
            <button
              className="px-3 py-1.5 rounded text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              onClick={async () => {
                const c = chartRef.current;
                if (!c) return;
                try {
                  const canvas = (c as any).canvas as HTMLCanvasElement | undefined;
                  if (!canvas) {
                    alert("キャンバスが見つかりませんでした");
                    return;
                  }
                  if (!("clipboard" in navigator) || typeof (window as any).ClipboardItem === "undefined") {
                    alert("このブラウザは画像のクリップボードコピーに対応していません");
                    return;
                  }
                  await new Promise<void>((resolve, reject) => {
                    canvas.toBlob(async (blob) => {
                      try {
                        if (!blob) return reject(new Error("Blob生成に失敗"));
                        const item = new (window as any).ClipboardItem({ "image/png": blob });
                        await (navigator as any).clipboard.write([item]);
                        resolve();
                      } catch (e) {
                        reject(e);
                      }
                    }, "image/png");
                  });
                  alert("画像をクリップボードにコピーしました");
                } catch (err) {
                  console.error(err);
                  alert("クリップボードへのコピーに失敗しました");
                }
              }}
            >
              画像をコピー（クリップボード）
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
