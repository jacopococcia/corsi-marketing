import type { Category, CourseFilterState, SortOption } from '../types/models';

interface CourseFiltersProps {
  filters: CourseFilterState;
  categories: Category[];
  onChange: (patch: Partial<CourseFilterState>) => void;
  onReset: () => void;
  activeFilterCount: number;
}

export function SortSelect({
  value,
  onChange,
}: {
  value: SortOption;
  onChange: (val: SortOption) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="ordina-corsi" className="text-xs font-medium text-[#475569] whitespace-nowrap">
        Ordina per
      </label>
      <select
        id="ordina-corsi"
        value={value}
        onChange={(e) => onChange(e.target.value as SortOption)}
        className="max-w-full min-w-0 min-h-[44px] sm:min-h-[40px] px-3 py-1.5 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:border-[#0369A1]"
      >
        <option value="relevance">Rilevanza</option>
        <option value="recommended">Consigliati</option>
        <option value="newest">Più recenti</option>
        <option value="price_asc">Prezzo crescente</option>
        <option value="price_desc">Prezzo decrescente</option>
        <option value="duration_asc">Durata crescente</option>
        <option value="title_asc">Titolo A–Z</option>
      </select>
    </div>
  );
}

export function CourseFilters({
  filters,
  categories,
  onChange,
  onReset,
  activeFilterCount,
}: CourseFiltersProps) {
  const mainCategories = categories
    .filter((c) => c.parentId === null && c.isActive)
    .sort((a, b) => a.order - b.order);

  const selectedMain = mainCategories.find((c) => c.slug === filters.categorySlug);
  const subcategories = selectedMain
    ? categories.filter((c) => c.parentId === selectedMain.id && c.isActive)
    : [];

  return (
    <aside aria-label="Filtri catalogo" className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-5">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
        <h2 className="font-display text-sm font-semibold text-[#0F172A]">Filtra risultati</h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-[#0369A1] hover:text-[#0F172A] underline"
          >
            Rimuovi filtri ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Tipo di contenuto */}
      <div>
        <span className="block text-xs font-semibold text-[#0F172A] mb-2">Tipo di contenuto</span>
        <div className="grid grid-cols-3 gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg">
          {(
            [
              { id: 'all', label: 'Tutto' },
              { id: 'courses', label: 'Corsi' },
              { id: 'books', label: 'Libri' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ contentType: opt.id })}
              aria-pressed={filters.contentType === opt.id}
              className={`px-2 py-2 min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filters.contentType === opt.id
                  ? 'bg-[#0369A1] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Categoria */}
      <div>
        <label htmlFor="filtro-categoria" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Categoria
        </label>
        <select
          id="filtro-categoria"
          value={filters.categorySlug}
          onChange={(e) => onChange({ categorySlug: e.target.value, subcategorySlug: 'all' })}
          className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
        >
          <option value="all">Tutte le categorie</option>
          {mainCategories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Sottocategoria */}
      {subcategories.length > 0 && (
        <div>
          <label htmlFor="filtro-sottocategoria" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
            Sottocategoria
          </label>
          <select
            id="filtro-sottocategoria"
            value={filters.subcategorySlug}
            onChange={(e) => onChange({ subcategorySlug: e.target.value })}
            className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
          >
            <option value="all">Tutte le sottocategorie</option>
            {subcategories.map((sub) => (
              <option key={sub.id} value={sub.slug}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Piattaforma */}
      <div>
        <label htmlFor="filtro-piattaforma" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Piattaforma
        </label>
        <select
          id="filtro-piattaforma"
          value={filters.source}
          onChange={(e) => onChange({ source: e.target.value as CourseFilterState['source'] })}
          className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
        >
          <option value="all">Tutte le piattaforme</option>
          <option value="corsi-it">Corsi.it</option>
          <option value="lezione-online">Lezione Online</option>
          <option value="udemy">Udemy</option>
          <option value="tryhackme">TryHackMe</option>
          <option value="digistore24">Digistore24</option>
        </select>
      </div>

      {/* Livello */}
      <div>
        <label htmlFor="filtro-livello" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Livello
        </label>
        <select
          id="filtro-livello"
          value={filters.level}
          onChange={(e) => onChange({ level: e.target.value as CourseFilterState['level'] })}
          className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
        >
          <option value="all">Tutti i livelli</option>
          <option value="Base">Base</option>
          <option value="Intermedio">Intermedio</option>
          <option value="Avanzato">Avanzato</option>
          <option value="Tutti i livelli">Adatto a tutti</option>
        </select>
      </div>

      {/* Durata */}
      <div>
        <label htmlFor="filtro-durata" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Durata indicativa
        </label>
        <select
          id="filtro-durata"
          value={filters.durationRange}
          onChange={(e) => onChange({ durationRange: e.target.value as CourseFilterState['durationRange'] })}
          className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
        >
          <option value="all">Qualsiasi durata</option>
          <option value="short">Breve (fino a 5 ore)</option>
          <option value="medium">Media (da 6 a 15 ore)</option>
          <option value="long">Estesa (oltre 15 ore)</option>
        </select>
      </div>

      {/* Formato */}
      <div>
        <label htmlFor="filtro-formato" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Formato
        </label>
        <select
          id="filtro-formato"
          value={filters.format}
          onChange={(e) => onChange({ format: e.target.value as CourseFilterState['format'] })}
          className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
        >
          <option value="all">Tutti i formati</option>
          <option value="Video on-demand">Video on-demand</option>
          <option value="Live online">Live online</option>
          <option value="Misto (Video + Live)">Misto (Video + Live)</option>
          <option value="Testo e risorse">Testo e risorse</option>
        </select>
      </div>

      {/* Fascia di prezzo */}
      <div>
        <label htmlFor="filtro-prezzo" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Prezzo
        </label>
        <select
          id="filtro-prezzo"
          value={filters.priceRange}
          onChange={(e) => onChange({ priceRange: e.target.value as CourseFilterState['priceRange'] })}
          className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
        >
          <option value="all">Qualsiasi prezzo</option>
          <option value="under_50">Sotto 50 €</option>
          <option value="50_150">Da 50 € a 150 €</option>
          <option value="over_150">Oltre 150 €</option>
          <option value="unavailable">Prezzo da verificare sulla fonte</option>
        </select>
      </div>

      {/* Lingua */}
      <div>
        <label htmlFor="filtro-lingua" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
          Lingua
        </label>
        <select
          id="filtro-lingua"
          value={filters.language}
          onChange={(e) => onChange({ language: e.target.value as CourseFilterState['language'] })}
          className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
        >
          <option value="all">Tutte le lingue</option>
          <option value="Italiano">Italiano</option>
          <option value="Inglese">Inglese</option>
        </select>
      </div>

      {/* Attestato */}
      <label className="flex items-center gap-2.5 pt-1 text-sm text-[#0F172A] cursor-pointer">
        <input
          type="checkbox"
          checked={filters.certificateOnly}
          onChange={(e) => onChange({ certificateOnly: e.target.checked })}
          className="w-4 h-4 rounded border-[#CBD5E1] text-[#0369A1]"
        />
        <span>Solo corsi con attestato previsto</span>
      </label>
    </aside>
  );
}
