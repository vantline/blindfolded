import { useEffect, useState } from 'react';
import Header from '../components/Header';
import { letterPairs } from '../data/letterpairs';
import { DEFAULT_SETTINGS, exportAll, importAll, loadSettings, resetAll, saveSetting, type Settings } from '../db/db';
import { imageUrl } from '../lib/util';

const IMAGE_CACHE = 'lp-images'; // vite.config.ts の runtimeCaching と同じ名前
const imageUrls = [...new Set(letterPairs.map((c) => imageUrl(c.image)))];

async function countCached(): Promise<number> {
  if (!('caches' in window)) return 0;
  const cache = await caches.open(IMAGE_CACHE);
  return (await cache.keys()).length;
}

export default function SettingsScreen() {
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  const [cached, setCached] = useState(0);
  const [dl, setDl] = useState<{ done: number; failed: number } | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    void loadSettings().then(setS);
    void countCached().then(setCached);
  }, []);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setS({ ...s, [key]: value });
    void saveSetting(key, value);
  }

  async function downloadImages() {
    const cache = await caches.open(IMAGE_CACHE);
    let done = 0;
    let failed = 0;
    setDl({ done, failed });
    const queue = [...imageUrls];
    const worker = async () => {
      for (let url = queue.shift(); url; url = queue.shift()) {
        try {
          if (!(await cache.match(url))) await cache.add(url);
          done++;
        } catch {
          failed++;
        }
        setDl({ done, failed });
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    setCached(await countCached());
    setMsg(failed ? `${failed}件失敗しました。通信状況を確認してもう一度試してください` : '画像の保存が完了しました');
  }

  async function doExport() {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bld-trainer-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function doImport(file: File) {
    try {
      await importAll(JSON.parse(await file.text()));
      setS(await loadSettings());
      setMsg('バックアップから復元しました');
    } catch (e) {
      setMsg(`復元に失敗しました: ${(e as Error).message}`);
    }
  }

  async function doReset() {
    if (!confirm('回答履歴・復習スケジュール・★・自己ベストをすべて消します。元に戻せません。よろしいですか？')) return;
    await resetAll();
    setMsg('学習データを消去しました');
  }

  return (
    <div className="screen">
      <Header title="設定" />
      <main className="settings">
        <section>
          <h2>レターペア</h2>
          <label className="row">
            <span>答えの単語を表示</span>
            <input type="checkbox" checked={s.showWord} onChange={(e) => update('showWord', e.target.checked)} />
          </label>
          <label className="row">
            <span>1日の新規カード数</span>
            <input
              type="number"
              min={0}
              max={540}
              value={s.lpNewPerDay}
              onChange={(e) => update('lpNewPerDay', Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
        </section>

        <section>
          <h2>オフライン</h2>
          <p className="muted small">
            画像 {cached} / {imageUrls.length} 枚を端末に保存済み（全部で約11MB）
          </p>
          <button className="primary" onClick={downloadImages} disabled={!!dl && dl.done + dl.failed < imageUrls.length}>
            {dl && dl.done + dl.failed < imageUrls.length
              ? `保存中… ${dl.done + dl.failed} / ${imageUrls.length}`
              : '全画像を保存する'}
          </button>
        </section>

        <section>
          <h2>データ</h2>
          <div className="btn-col">
            <button onClick={doExport}>バックアップを書き出す（JSON）</button>
            <label className="file-btn">
              バックアップから復元
              <input type="file" accept="application/json" onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
            </label>
            <button className="danger" onClick={doReset}>
              学習データを消去
            </button>
          </div>
        </section>

        {msg && <p className="toast">{msg}</p>}
      </main>
    </div>
  );
}
