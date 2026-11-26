# FESCO Bill Guide

## Platform
Web, responsive on mobile and desktop. English and Urdu.

## Stack
User-approved plan: Next.js, TypeScript, Tailwind CSS, Supabase, Vercel.
Supabase is accessed through its HTTPS Auth and REST APIs; no client-side service credentials.

## Users and purpose
Electricity consumers who want to locate their FESCO bill, understand it, and download or print it. Provide clear illustrated guidance and a handoff to the official PITC portal.

The main form supports reference numbers (14 digits) and customer IDs (10 digits), with automatic detection and explicit modes. Use the direct browser POST to PITC supplied by the user; bills and printing open on PITC in a new tab. Identifiers never pass through the application server or storage.

## Constraints
Independent informational website. Never imply official affiliation, invent bill results, expose real consumer identifiers, or store lookup entries. Automatic news uses verified official feeds; no fictional articles or dates. Contact is for website enquiries. Domain, operator contact details, Supabase credentials, and approved usable feeds have not been supplied.

## Brand commitments
Approved brief: white backgrounds, navy headings, blue action buttons, clear labels, large touch targets, English default and Urdu RTL.
