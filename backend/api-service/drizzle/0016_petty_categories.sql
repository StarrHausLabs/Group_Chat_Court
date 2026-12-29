-- The categories became petty-only. Old cases move to the closest new one.
UPDATE api.cases SET category = CASE category
  WHEN 'Dating' THEN 'Couples'
  WHEN 'Marriage' THEN 'Couples'
  WHEN 'Friendships' THEN 'Friends'
  WHEN 'Money' THEN 'Other'
  ELSE category END
WHERE category IN ('Dating', 'Marriage', 'Friendships', 'Money');
