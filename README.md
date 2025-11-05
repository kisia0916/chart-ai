JSONデータから円グラフ・棒グラフを生成する Next.js アプリです。

## Getting Started

依存関係をインストールして、開発サーバーを起動します:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

ブラウザで http://localhost:3000 を開き、左側のテキストエリアに JSON を貼り付けて「描画」を押すと、右側にグラフが表示されます。

対応フォーマット:

```json
{
	"title": "任意のタイトル",
		"type": "bar" | "bar-horizontal" | "pie",
	"data": [
			{ "X": "A", "Y": 10, "name": "東京" },
			{ "X": "B", "Y": 20, "name": "大阪" },
			{ "X": "C", "Y": 30, "name": "名古屋" }
	]
}
```

サンプル:

```json
{
	"title": "売上サマリー",
		"type": "bar-horizontal",
	"data": [
			{ "X": "1月", "Y": 120, "name": "東京" },
			{ "X": "2月", "Y": 90, "name": "大阪" },
			{ "X": "3月", "Y": 160, "name": "名古屋" }
	]
}
```

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## 使用ライブラリ

- react-chartjs-2 / Chart.js (グラフ描画)
- Zod (JSONバリデーション)
"# chart-ai" 
