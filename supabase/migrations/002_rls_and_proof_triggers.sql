-- Kalantra Migration 002: Database-Level Proof Enforcement Triggers,
-- Row Level Security (RLS) Policies & Quorum Publishing RPC

-- ============================================================
-- 1. MANDATORY PROOF ENFORCEMENT TRIGGERS
-- ============================================================

create or replace function enforce_sources_before_publish()
returns trigger
language plpgsql
as $$
declare
  has_source boolean := false;
begin
  if new.published = false then
    return new;
  end if;

  if tg_table_name = 'events' then
    select exists(select 1 from event_sources where event_id = new.id) into has_source;
  elsif tg_table_name = 'links' then
    select exists(select 1 from link_sources where link_id = new.id) into has_source;
  elsif tg_table_name = 'perspectives' then
    select exists(select 1 from perspective_sources where perspective_id = new.id) into has_source;
  elsif tg_table_name = 'persons' then
    select exists(select 1 from person_sources where person_id = new.id) into has_source;
  end if;

  if not has_source then
    raise exception 'Kalantra Proof Rule violation: % (id=%) cannot be published without at least one verified source.', tg_table_name, new.id;
  end if;

  return new;
end;
$$;

create trigger trg_events_require_source
before insert or update on events
for each row execute function enforce_sources_before_publish();

create trigger trg_links_require_source
before insert or update on links
for each row execute function enforce_sources_before_publish();

create trigger trg_perspectives_require_source
before insert or update on perspectives
for each row execute function enforce_sources_before_publish();

create trigger trg_persons_require_source
before insert or update on persons
for each row execute function enforce_sources_before_publish();

create or replace function enforce_narrative_verification()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' then
    if new.verifier_score < 1.0 then
      raise exception 'Kalantra Narrative Rule: verifier_score must be 1.0 before publishing narrative id=%.', new.id;
    end if;
    if jsonb_typeof(new.citation_map) <> 'array' or jsonb_array_length(new.citation_map) = 0 then
      raise exception 'Kalantra Narrative Rule: citation_map must map sentences to verified evidence_claims before publishing narrative id=%.', new.id;
    end if;
    if cardinality(new.reviewed_by) = 0 then
      raise exception 'Kalantra Narrative Rule: narrative id=% requires human reviewer approval.', new.id;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_narratives_require_verification
before insert or update on narrative_reconstructions
for each row execute function enforce_narrative_verification();

-- Prevent contributors from escalating their own trust_tier or verification_status
create or replace function protect_contributor_privilege_columns()
returns trigger
language plpgsql
as $$
begin
  if current_user not in ('postgres', 'service_role') and not exists (
    select 1 from contributor_profiles
    where user_id = auth.uid() and trust_tier in ('senior_moderator', 'admin') and verification_status = 'verified'
  ) then
    if new.trust_tier <> old.trust_tier or new.verification_status <> old.verification_status then
      raise exception 'Permission denied: cannot self-modify trust_tier or verification_status.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_protect_contributor_columns
before update on contributor_profiles
for each row execute function protect_contributor_privilege_columns();

-- ============================================================
-- 2. ROLE HELPER FUNCTIONS
-- ============================================================

create or replace function is_verified_contributor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from contributor_profiles
    where user_id = auth.uid()
      and verification_status = 'verified'
      and trust_tier in ('verified_contributor', 'domain_reviewer', 'senior_moderator', 'admin')
  );
$$;

create or replace function is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from contributor_profiles
    where user_id = auth.uid()
      and verification_status = 'verified'
      and trust_tier in ('domain_reviewer', 'senior_moderator', 'admin')
  );
$$;

-- ============================================================
-- 3. ENABLE ROW LEVEL SECURITY & DEFINE POLICIES
-- ============================================================

alter table countries enable row level security;
alter table eras enable row level security;
alter table realms enable row level security;
alter table events enable row level security;
alter table event_countries enable row level security;
alter table persons enable row level security;
alter table event_persons enable row level security;
alter table sources enable row level security;
alter table event_sources enable row level security;
alter table person_sources enable row level security;
alter table realm_snapshots enable row level security;
alter table media_items enable row level security;
alter table perspective_groups enable row level security;
alter table perspectives enable row level security;
alter table perspective_sources enable row level security;
alter table links enable row level security;
alter table link_sources enable row level security;
alter table evidence_claims enable row level security;
alter table narrative_reconstructions enable row level security;
alter table contributor_profiles enable row level security;
alter table submissions enable row level security;
alter table revision_history enable row level security;
alter table dispute_reports enable row level security;

-- Public Read Policies (Published Records Only)
create policy "Public read countries" on countries for select using (true);
create policy "Public read perspective_groups" on perspective_groups for select using (true);
create policy "Public read published eras" on eras for select using (published = true or is_reviewer());
create policy "Public read published realms" on realms for select using (published = true or is_reviewer());
create policy "Public read published events" on events for select using (published = true or is_reviewer());
create policy "Public read published persons" on persons for select using (published = true or is_reviewer());
create policy "Public read published perspectives" on perspectives for select using (published = true or is_reviewer());
create policy "Public read published links" on links for select using (published = true or is_reviewer());
create policy "Public read published realm_snapshots" on realm_snapshots for select using (published = true or is_reviewer());
create policy "Public read published media_items" on media_items for select using (published = true or is_reviewer());
create policy "Public read published claims" on evidence_claims for select using (published = true or is_reviewer());
create policy "Public read published narratives" on narrative_reconstructions for select using (status = 'published' or is_reviewer());

create policy "Public read event_countries" on event_countries for select using (
  exists (select 1 from events e where e.id = event_id and (e.published = true or is_reviewer()))
);
create policy "Public read event_persons" on event_persons for select using (
  exists (select 1 from events e where e.id = event_id and (e.published = true or is_reviewer()))
);
create policy "Public read event_sources" on event_sources for select using (
  exists (select 1 from events e where e.id = event_id and (e.published = true or is_reviewer()))
);
create policy "Public read person_sources" on person_sources for select using (
  exists (select 1 from persons p where p.id = person_id and (p.published = true or is_reviewer()))
);
create policy "Public read perspective_sources" on perspective_sources for select using (
  exists (select 1 from perspectives p where p.id = perspective_id and (p.published = true or is_reviewer()))
);
create policy "Public read link_sources" on link_sources for select using (
  exists (select 1 from links l where l.id = link_id and (l.published = true or is_reviewer()))
);
create policy "Public read sources attached to published entities" on sources for select using (
  is_reviewer()
  or exists (select 1 from event_sources es join events e on e.id = es.event_id where es.source_id = id and e.published = true)
  or exists (select 1 from link_sources ls join links l on l.id = ls.link_id where ls.source_id = id and l.published = true)
  or exists (select 1 from perspective_sources ps join perspectives p on p.id = ps.perspective_id where ps.source_id = id and p.published = true)
  or exists (select 1 from person_sources prs join persons pr on pr.id = prs.person_id where prs.source_id = id and pr.published = true)
  or exists (select 1 from realm_snapshots rs where rs.source_id = id and rs.published = true)
  or exists (select 1 from evidence_claims ec where ec.source_id = id and ec.published = true)
);

-- Public revision history transparency
create policy "Public read revision_history" on revision_history for select using (true);

-- Contributor & Submission Policies
create policy "Users view own profile or reviewers view all" on contributor_profiles
  for select using (user_id = auth.uid() or is_reviewer());
create policy "Users update own bio" on contributor_profiles
  for update using (user_id = auth.uid());

create policy "Verified contributors insert own submissions" on submissions
  for insert with check (submitter_id = auth.uid() and is_verified_contributor());
create policy "Submitter and reviewers view submissions" on submissions
  for select using (submitter_id = auth.uid() or is_reviewer());
create policy "Reviewers update submission decisions" on submissions
  for update using (is_reviewer() and submitter_id <> auth.uid());

-- Dispute reports (anyone authenticated can file; reviewers manage SLA)
create policy "Users insert dispute_reports" on dispute_reports
  for insert with check (auth.uid() is not null);
create policy "Reporter or reviewers view dispute_reports" on dispute_reports
  for select using (reporter_id = auth.uid() or is_reviewer());
create policy "Reviewers resolve dispute_reports" on dispute_reports
  for update using (is_reviewer());

-- ============================================================
-- 4. QUORUM REVIEW DECISION RPC
-- ============================================================

create or replace function record_submission_review(
  p_submission_id bigint,
  p_decision text,
  p_note text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub submissions%rowtype;
  v_uid uuid := auth.uid();
begin
  if not is_reviewer() then
    raise exception 'Only verified domain reviewers can record decisions.';
  end if;

  if p_decision not in ('approve', 'needs_proof', 'reject') then
    raise exception 'Invalid decision: %', p_decision;
  end if;

  select * into v_sub from submissions where id = p_submission_id for update;
  if not found then
    raise exception 'Submission % not found', p_submission_id;
  end if;

  if v_sub.submitter_id = v_uid then
    raise exception 'Conflict of interest: submitter cannot review own submission.';
  end if;

  if v_sub.reviewer_1_id is null then
    update submissions
    set reviewer_1_id = v_uid,
        reviewer_1_decision = p_decision,
        reviewer_1_note = p_note,
        status = case
          when p_decision = 'reject' then 'rejected'
          when p_decision = 'needs_proof' then 'needs_proof'
          when v_sub.sensitivity_tier = 'standard' then 'approved'
          else 'second_review_required'
        end,
        decided_at = case
          when p_decision <> 'approve' or v_sub.sensitivity_tier = 'standard' then now()
          else null
        end
    where id = p_submission_id;

    if p_decision = 'approve' and v_sub.sensitivity_tier <> 'standard' then
      return 'second_review_required';
    elsif p_decision = 'approve' then
      return 'approved';
    else
      return p_decision;
    end if;
  else
    if v_sub.reviewer_1_id = v_uid then
      raise exception 'Two distinct reviewers are required for sensitive or contested submissions.';
    end if;

    update submissions
    set reviewer_2_id = v_uid,
        reviewer_2_decision = p_decision,
        reviewer_2_note = p_note,
        status = case
          when p_decision = 'reject' then 'rejected'
          when p_decision = 'needs_proof' then 'needs_proof'
          when v_sub.reviewer_1_decision = 'approve' and p_decision = 'approve' then 'approved'
          else 'needs_proof'
        end,
        decided_at = now()
    where id = p_submission_id;

    return case
      when v_sub.reviewer_1_decision = 'approve' and p_decision = 'approve' then 'approved'
      else p_decision
    end;
  end if;
end;
$$;
