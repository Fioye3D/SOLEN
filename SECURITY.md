# Security

Report suspected vulnerabilities privately to the repository owner through an established private channel. Include the affected route, commit and reproduction steps with synthetic data. Keep credentials and personal information out of issues and pull requests.

Use a publishable key with row-level security for catalog reads. Keep local settings in .env.local. Never commit service-role keys, database passwords or supplier tokens. If a secret is exposed, revoke or rotate it immediately and notify the owner.

Before releasing database changes, verify anonymous and authenticated users can read only intended published records and cannot modify catalog data.
