-- Internal list of vehicles that only exist in the knowledge base (bikes, quads, excluded vans ...),
-- not on the website. vehicle_knowledge may point to vehicles OR knowledge_only_vehicles (Fausto 14.12.2026).
create table public.knowledge_only_vehicles (
  vehicle_id text primary key,
  make text,
  model text not null,
  kind text not null check (kind in ('motorcycle','quad','scooter','van','other')),
  note text,
  created_at timestamptz not null default now()
);
alter table public.knowledge_only_vehicles enable row level security;
revoke all on public.knowledge_only_vehicles from anon, authenticated;

alter table public.vehicle_knowledge drop constraint vehicle_knowledge_vehicle_id_fkey;

create or replace function public.vehicle_knowledge_check_vehicle() returns trigger
language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from public.vehicles where vehicle_id = new.vehicle_id)
     and not exists (select 1 from public.knowledge_only_vehicles where vehicle_id = new.vehicle_id) then
    raise exception 'vehicle_knowledge: unknown vehicle_id %', new.vehicle_id;
  end if;
  return new;
end $$;
revoke execute on function public.vehicle_knowledge_check_vehicle() from public, anon, authenticated;

create trigger vehicle_knowledge_check_vehicle
before insert or update of vehicle_id on public.vehicle_knowledge
for each row execute function public.vehicle_knowledge_check_vehicle();

insert into public.knowledge_only_vehicles (vehicle_id, make, model, kind) values
('principe-alvino-v1','Principe','Alvino V1','motorcycle'),
('bravado-aphid','Bravado','Aphid','motorcycle'),
('lcc-avarus','LCC','Avarus','motorcycle'),
('nagasaki-carbon-rs','Nagasaki','Carbon RS','motorcycle'),
('western-cliffhanger-72','Western','Cliffhanger ''72','motorcycle'),
('dinka-double-t','Dinka','Double-T','motorcycle'),
('dinka-enduro-72','Dinka','Enduro ''72','motorcycle'),
('principe-esskey','Principe','Esskey','motorcycle'),
('ubermacht-fcr-1000','Übermacht','FCR 1000','motorcycle'),
('principe-lectro','Principe','Lectro','motorcycle'),
('maibatsu-manchez','Maibatsu','Manchez','motorcycle'),
('western-nightblade','Western','Nightblade','motorcycle'),
('maibatsu-sanchez','Maibatsu','Sanchez','motorcycle'),
('nagasaki-sfb-1000','Nagasaki','SFB 1000','motorcycle'),
('western-sovereign-107','Western','Sovereign 107','motorcycle'),
('western-zombie-bobber','Western','Zombie Bobber','motorcycle'),
('nagasaki-street-blazer','Nagasaki','Street Blazer','quad'),
('dinka-verus','Dinka','Verus','quad');
