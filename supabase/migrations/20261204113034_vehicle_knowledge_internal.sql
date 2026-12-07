-- Internal knowledge base per vehicle (Fausto 04.12.2026). Not public: RLS on, no policies.
create table public.vehicle_knowledge (
  note_id bigserial primary key,
  vehicle_id text not null references public.vehicles(vehicle_id) on update cascade,
  category text not null check (category in ('handling','drift','offroad','performance','strength','parts','standout','location','value','other')),
  claim_key text not null,          -- short key that groups the same statement from different sources, e.g. 'drift-needs-transmission'
  claim text not null,              -- the statement in German, as said by the source
  source_type text not null check (source_type in ('creator','leonida-racing','rockstar','press','community')),
  source_name text not null,        -- e.g. 'EenGamer', 'StevieWunderKid', 'Fausto'
  source_title text,
  source_url text,
  source_date date,
  used_in_text boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  created_by text not null default 'claude'
);
create index vehicle_knowledge_vehicle_idx on public.vehicle_knowledge(vehicle_id);
alter table public.vehicle_knowledge enable row level security;
revoke all on public.vehicle_knowledge from anon, authenticated;
revoke all on sequence public.vehicle_knowledge_note_id_seq from anon, authenticated;

-- Status per vehicle + statement: 1Q / 2Q (two or more different sources) / LR (confirmed by Fausto)
create view public.vehicle_knowledge_status with (security_invoker = true) as
select vehicle_id, claim_key,
       min(category) as category,
       count(distinct source_name) as sources,
       string_agg(distinct source_name, ', ') as source_names,
       bool_or(source_type = 'leonida-racing') as lr_confirmed,
       bool_or(used_in_text) as used_in_text,
       case when bool_or(source_type = 'leonida-racing') then 'LR'
            when count(distinct source_name) >= 2 then '2Q'
            else '1Q' end as status,
       min(claim) as example_claim
from public.vehicle_knowledge
group by vehicle_id, claim_key;
revoke all on public.vehicle_knowledge_status from anon, authenticated;
comment on table public.vehicle_knowledge is 'Internal (not public). Everything we learn about a vehicle from videos, own tests and sources. Vehicle texts may only use statements with status 2Q or LR (vehicle_knowledge_status).';