import Header from '../components/Header';

export default function About() {
  return (
    <div className="screen">
      <Header title="このアプリについて" />
      <div className="about-hero">
        <img src={`${import.meta.env.BASE_URL}pwa-192x192.png`} alt="" />
        <h2>BLDトレーナー</h2>
        <span className="beta">β版</span>
      </div>
      <p className="about-desc">
        ルービックキューブの目隠し（BLD）の練習アプリ。ステッカーの色を文字に置き換える練習と、2文字からイメージを思い出すレターペアの練習ができる。苦手なものほど多く出題される。
      </p>
      <dl className="about-list">
        <div>
          <dt>バージョン</dt>
          <dd>{__APP_VERSION__}</dd>
        </div>
        <div>
          <dt>最終更新日</dt>
          <dd>{__BUILD_DATE__}</dd>
        </div>
        <div>
          <dt>記録の保存先</dt>
          <dd>この端末の中だけ</dd>
        </div>
      </dl>
    </div>
  );
}
