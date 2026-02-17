type PageHeroProps = {
  title: string;
  description: string;
};

export function PageHero({title, description}: PageHeroProps) {
  return (
    <section className="rounded-3xl border border-cyan-100 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-700 sm:text-lg">
        {description}
      </p>
    </section>
  );
}
