import { Link } from "react-router-dom";

export default function ServiceCard({ service }) {
  const priceLabel =
    {
      minute: "menit",
      hour: "jam",
      day: "hari",
    }[service.price_type] || service.price_type;

  return (
    <article className="card-interactive bg-white border border-line rounded-lg overflow-hidden hover:shadow-md hover:border-court/40 group flex flex-col h-full">
      <div className="h-32 bg-court flex items-center justify-center relative overflow-hidden">
        <span className="font-display text-3xl text-chalk/15 font-bold tracking-widest select-none transition-transform duration-300 group-hover:scale-105">
          {service.category_name?.toUpperCase() || "LAPANGAN"}
        </span>
        {/* Garis lapangan tipis sebagai motif visual Reservin */}
        <div className="absolute inset-0 border-2 border-chalk/15 m-3 rounded pointer-events-none" />
        <div className="absolute inset-y-3 left-1/2 w-px bg-chalk/10 pointer-events-none" />
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-ember-text uppercase tracking-wide mb-1">
            {service.category_name}
          </p>
          <h3 className="font-display text-xl font-semibold text-ink leading-snug mb-1">
            {service.name}
          </h3>
          <p className="text-sm text-ink/70">{service.merchant_name}</p>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-line/60 gap-3">
          <div>
            <span className="font-display text-xl font-bold text-court">
              Rp{Number(service.price).toLocaleString("id-ID")}
            </span>
            <span className="text-xs text-ink/65"> /{priceLabel}</span>
          </div>
          <Link
            to={`/services/${service.service_uuid}`}
            className="btn-smooth bg-court group-hover:bg-ember text-chalk group-hover:text-ink font-semibold text-sm px-4 py-2.5 rounded-md min-h-[44px] inline-flex items-center"
          >
            Pesan
          </Link>
        </div>
      </div>
    </article>
  );
}
