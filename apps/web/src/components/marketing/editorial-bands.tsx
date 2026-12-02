'use client';

/**
 * Two bands the reference layout has and the site did not: a strip directly under the hero, and an
 * editorial "who we are" band with a dark figure block.
 *
 * The reference fills its strip with client logos and its story band with testimonial portraits. Neither
 * is available to us honestly — we have no permission-cleared client marks and no quotes to publish — so
 * the strip carries the catalogue and the story band carries the model's own numbers.
 */

const PODS = ['Creative', 'Growth', 'Strategy', 'Automation', 'Interactive', 'REMAU'] as const;

export function PodStrip() {
  return (
    <section aria-label="The catalogue" className="ed-strip">
      <div className="section-spectrum" aria-hidden="true" />
      <div className="nova-shell ed-strip__inner">
        {PODS.map((name, i) => (
          <span key={name} className="ed-strip__item">
            <span className="ed-strip__name">{name}</span>
            {i < PODS.length - 1 ? (
              <span className="ed-strip__plus" aria-hidden="true">
                +
              </span>
            ) : null}
          </span>
        ))}
      </div>
    </section>
  );
}

const FIGURES = [
  { value: '3', label: 'Clients per pod', note: 'A strict maximum, not an average' },
  { value: '120–360', label: 'Credits a month', note: 'Published per pod, before the first request' },
  { value: '8–168h', label: 'Commitment window', note: 'By priority, measured on both sides' },
] as const;

const CAPABILITIES = [
  'Brand systems',
  'Campaigns',
  'Lifecycle',
  'Analytics',
  'Automation',
  'Product surfaces',
  'Prototyping',
  'Remote assistance',
] as const;

export function AboutBand() {
  return (
    <section className="ed-about" aria-label="What GC3 is">
      <div className="nova-shell ed-about__grid">
        <div className="ed-about__copy">
          <p className="ed-eyebrow">Who we are</p>
          <h2 className="ed-title">
            A delivery model,
            <br />
            not a rate card.
          </h2>
          <p className="ed-lede">
            GC³ is how Quantocos sells delivery: one standing team composed around one outcome, on a
            published monthly pool. The manager is named before the first request, so nothing has to be
            explained twice and nothing is re-quoted mid-quarter.
          </p>

          <ul className="ed-pills" aria-label="What the pods cover">
            {CAPABILITIES.map((c) => (
              <li key={c} className="ed-pill">
                {c}
              </li>
            ))}
          </ul>
        </div>

        <div className="ed-figures">
          <div className="ed-figures__card">
            <div className="ed-figures__rings" aria-hidden="true" />
            <p className="ed-figures__head">The model in three numbers</p>
            <dl className="ed-figures__list">
              {FIGURES.map((f) => (
                <div key={f.label} className="ed-figures__row">
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                  <p>{f.note}</p>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
