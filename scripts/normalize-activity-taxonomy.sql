-- Activity taxonomy used by SideQuest.
-- The first array value is the main category; remaining values are searchable tags.
with classified as (
  select id, name, categories,
    case
      when 'Workshop' = any(coalesce(categories, array[]::text[])) or lower(name) ~ '(workshop|masterclass|proeverij|pottery|keramiek|marmeren|houtbranden|pyrografie|beschilderen|paint throwing|artsy avenue|grachten atelier|club clay|myjelwery|sip & clay|epoxy)' then 'Workshops & tastings'
      when categories && array['Kit','DIY']::text[] or lower(name) ~ '(couch escape|proshot|scaremail|3d puzzel|string kit|coaster kit|served card set|diy cocktail)' then 'At home'
      when 'Musum & Exposities' = any(coalesce(categories, array[]::text[])) or lower(name) ~ '(anne frank|pop air|gouda cheese experience|itsmedoloris|domunder|naturalis|rijksmuseum|van gogh|bosche bollen)' then 'Culture & museums'
      when 'Atractiepark' = any(coalesce(categories, array[]::text[])) or lower(name) ~ '(artis micropica|pantropica)' then 'Attractions & day trips'
      when 'Escape room' = any(coalesce(categories, array[]::text[])) or lower(name) ~ '(escape|games and racing|arcade|pubquiz|puzzel|jeu de boules|pingpong|laserball|speelpark|the madhouse)' then 'Games & challenges'
      when 'Karaoke' = any(coalesce(categories, array[]::text[])) or lower(name) ~ '(pleinbioscoop|holy moli|gimme gimme|dusk:|karaoke)' then 'Shows & nights out'
      when categories && array['Fysiek','Adrenaline']::text[] then 'Active & adventure'
      when 'Eten & Drinken' = any(coalesce(categories, array[]::text[])) or lower(name) ~ '(cocktail|spareribs|aardbeien|borrelvaart|bierfestival|heineken|ramen|kebab)' then 'Food & drink experiences'
      when 'Creatief' = any(coalesce(categories, array[]::text[])) then 'Workshops & tastings'
      when 'Avondje uit' = any(coalesce(categories, array[]::text[])) then 'Shows & nights out'
      when lower(name) ~ '(de nijverheid|karma kebab)' then 'Shows & nights out'
      else 'Attractions & day trips'
    end as main_category
  from public.sidequest_activities
  where cardinality(coalesce(categories, array[]::text[])) = 0
     or categories && array['Wisselende opties','Eten & Drinken','Workshop','Avondje uit','Creatief','Fysiek','Musum & Exposities','Adrenaline','Escape room','Karaoke','Kit','Atractiepark','DIY']::text[]
), normalized as (
  select id, main_category,
    array(
      select distinct tag from (
        select case old_tag
          when 'Wisselende opties' then 'Changing programme'
          when 'Eten & Drinken' then 'Food & drink'
          when 'Workshop' then 'Workshop'
          when 'Avondje uit' then 'Evening'
          when 'Creatief' then 'Creative'
          when 'Fysiek' then 'Active'
          when 'Musum & Exposities' then 'Museum'
          when 'Adrenaline' then 'Adrenaline'
          when 'Escape room' then 'Escape room'
          when 'Karaoke' then 'Karaoke'
          when 'Kit' then 'Kit'
          when 'Atractiepark' then 'Theme park'
          when 'DIY' then 'DIY'
        end as tag
        from unnest(coalesce(classified.categories, array[]::text[])) as old_tag
        union all select case when lower(classified.name) ~ '(proeverij|masterclass)' then 'Tasting' end
        union all select case when lower(classified.name) ~ '(museum|expositie|anne frank|naturalis|rijksmuseum|van gogh)' then 'Museum' end
        union all select case when lower(classified.name) ~ '(escape)' then 'Escape room' end
        union all select case when lower(classified.name) ~ '(karaoke)' then 'Karaoke' end
      ) tags
      where tag is not null and tag <> main_category
    ) as tags
  from classified
)
update public.sidequest_activities as activity
set categories = array_prepend(normalized.main_category, normalized.tags)
from normalized
where activity.id = normalized.id;
