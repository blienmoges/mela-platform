# Mela demo: "Hanna's journey" (about 4 minutes)

Run the backend (`uv run mela-backend`), open `http://localhost:8000/docs` as a backup, and keep a terminal ready.
Every step below also works from the Next.js UI once it is wired.

```bash
API=http://localhost:8000/api/v1
```

## 1. She asks for help without reporting (M21 → M22)

```bash
curl -s $API/assistance/review -H 'content-type: application/json' \
  -d '{"category":"legal","institution_id":"ewla","region":"Addis Ababa","preferred_language":"am"}'
curl -s $API/assistance -H 'content-type: application/json' \
  -d '{"category":"legal","institution_id":"ewla","region":"Addis Ababa","preferred_language":"am","consent":true}'
```
Say: *"No account, no name, no incident details. She gets a private token, and Mela stores only an HMAC of it. Without the token, nobody can read her request, including us."*

## 2. She tells her story once

```bash
curl -s $API/reports -H 'content-type: application/json' -d '{
 "incident_types":["physical","emotional"],"narrative":"He threatened me with a knife.",
 "when":"last_week","region":"Addis Ababa","perpetrator_relationship":"partner_or_spouse",
 "needs":["legal","shelter"],"safe_times":"mornings"}'
TOKEN=MELA-....   # from the response
```
Show `risk.level = high`: Mela flagged danger without any AI.

## 3. Tell-It-Once Pass: she decides who sees what

```bash
curl -s $API/me/share/preview -H "X-Mela-Token: $TOKEN" -H 'content-type: application/json' \
  -d '{"institution_id":"enws","fields":["category","region","incident_types","safe_times"]}'
curl -s $API/me/share -H "X-Mela-Token: $TOKEN" -H 'content-type: application/json' \
  -d '{"institution_id":"enws","fields":["category","region","incident_types","safe_times"],"consent":true}'
```
Say: *"The shelter gets the type of harm and safe times, not her story. It's sealed with the shelter's own key, so only they can open it. This is the National GBV Case Management Guideline's 'no repeated disclosure' principle, built into the system."*

## 4. The provider opens it, and she sees that they did

```bash
curl -s $API/demo/institution-credentials/enws     # demo only
curl -s $API/provider/referrals/<id> -H 'X-Institution-Id: enws' -H 'X-Institution-Secret: ...' -H 'X-Institution-Private-Key: ...'
curl -s $API/provider/referrals/<id>/status -H ... -d '{"status":"in_contact","message_for_survivor":"We will call in the morning."}'
curl -s $API/track -H 'content-type: application/json' -d "{\"token\":\"$TOKEN\"}"
```
Show the timeline: sent → opened → received → in_contact. *"Referrals no longer disappear. She can see where her case is and who opened it."*

## 5. She changes her mind

```bash
curl -s -X POST $API/me/referrals/<id>/revoke -H "X-Mela-Token: $TOKEN"
```
The provider now gets **410 consent withdrawn**.

## 6. Her partner grabs the phone (the moment judges remember)

```bash
curl -s -X PUT $API/me/safety/duress -H "X-Mela-Token: $TOKEN" -H 'content-type: application/json' \
  -d '{"duress_phrase":"blue river","trusted_contact_phone":"+251911000000","coded_message":"Can you bring the buna tomorrow?"}'
curl -s $API/track -H 'content-type: application/json' -d '{"token":"blue river"}'
curl -s $API/demo/outbox
```
*"He sees 'No record found'. Her sister gets a text about coffee. That's the alert."*

## 7. Evidence that holds up

```bash
curl -s $API/me/evidence -H "X-Mela-Token: $TOKEN" -F file=@screenshot.png -F caption="threat"
curl -s $API/ledger/verify
```
*"Encrypted, out of her gallery, fingerprinted in a tamper-evident ledger. A lawyer can prove the file existed, unchanged, on that date."*

## 8. A woman with a basic phone

```bash
for t in "" "7" "7*2" "7*2*4" "7*2*4*2" "7*2*4*2*3" "7*2*4*2*3*1"; do
  curl -s $API/ussd -d "sessionId=1&serviceCode=*384#&phoneNumber=+251911555666&text=$t"; echo; echo ---; done
```
*"It looks like a coffee-tips service. Press 7 and it's Mela."*

## 9. For UN Women: data without surveillance

```bash
curl -s -X POST "$API/demo/seed-activity?n=40"     # synthetic data
curl -s $API/insights/summary
curl -s $API/insights/service-gaps
```
*"Regional demand, referral response times, and where services are missing, with every group under 5 people suppressed."*
