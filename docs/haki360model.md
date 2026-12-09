\# HAKI 360 ML MODEL — Backend Integration Guide (Python)



\*\*Target Space:\*\* `peterkariuk1/haki360-acc-triage` (Public Hugging Face Space)  

\*\*Endpoint:\*\* `/triage\_stream`  

\*\*Client Library:\*\* `gradio\_client` (Python)



\---



\## 1. Installation \& Connection



Install the Gradio Python client:



```bash

pip install gradio\_client

```



Connect directly to the public Space (`peterkariuk1/haki360-acc-triage`):



```python

from gradio\_client import Client



client = Client("peterkariuk1/haki360-acc-triage")

```



Because `peterkariuk1/haki360-acc-triage` is a \*\*public\*\* Space, you do not need to pass a Hugging Face token (`token`) to connect.



\---



\## 2. How Input Works (`submission\_stream`)



The `/triage\_stream` endpoint accepts \*\*1 required parameter\*\*:



\* \*\*`submission\_stream`\*\* (`str`, \*\*Required\*\*): A plain-text string containing the parsed text from the help form and any extracted/submitted files. Do \*\*not\*\* wrap the input in a JSON object—pass a `str`.



\### Source Tags (Optional, Recommended)



Source tags are \*\*not required\*\*. If you omit source tags, chunks default to `"Submitted Text Stream"`. When your backend parses multiple files or sections, prefixing each section with `\[SOURCE: ...]` helps map `evidence\_citations\[].source` back to the originating file or section in the frontend:



```python

def format\_stream(sections: list\[tuple\[str | None, str]]) -> str:

&#x20;   blocks = \[]

&#x20;   for source, text in sections:

&#x20;       clean = (text or "").strip()

&#x20;       if not clean:

&#x20;           continue

&#x20;       if source:

&#x20;           blocks.append(f"\\n{clean}")

&#x20;       else:

&#x20;           blocks.append(clean)

&#x20;   return "\\n\\n".join(blocks)

```



\---



\## 3. Sample Plain-Text Input (Kiganjo Land Sale Example)



```text



Complainant: Peter Kamau Kariuki, National ID No. 24891034, residing in Nyeri County.

Signed consent and declaration attached. Respondent: Advocate at Kariuki \& Associates Advocates (Advocate).

Nature of matter: Sale of agricultural parcel in Kiganjo/Mathira area and client funds received by the advocate on behalf of the complainant.

Complaint summary: I instructed the advocate to handle the completion of my land sale transaction and receive the balance of the purchase price of KSh 650,000. The buyer paid KSh 650,000 to the advocate's firm in August 2026. Since then, the advocate has withheld the funds and failed to remit the money to me despite repeated calls, WhatsApp messages, and a formal demand letter.



\[SOURCE: Mpesa\_And\_Bank\_Receipt.pdf | p.1]

Transaction Date: 14/08/2026. Amount Received by Law Firm Account: KES 650,000.00.

Reference: Land Sale Balance - Parcel Nyeri/Kiganjo/1142. Status: Completed / Cleared.

No subsequent remittance or statement of account has been issued to the complainant.



\[SOURCE: Demand\_Letter\_Copy.pdf | p.1]

Dated 22/10/2026. Formal demand requesting release of KSh 650,000 withheld sale proceeds and a full statement of account within 14 days. No response received.

```



\### Calling `/triage\_stream` in Python



```python

from gradio\_client import Client



client = Client("peterkariuk1/haki360-acc-triage")



submission\_stream = """

Complainant: Peter Kamau Kariuki, National ID No. 24891034, residing in Nyeri County.

Signed consent and declaration attached. Respondent: Advocate at Kariuki \& Associates Advocates (Advocate).

Nature of matter: Sale of agricultural parcel in Kiganjo/Mathira area and client funds received by the advocate on behalf of the complainant.

Complaint summary: I instructed the advocate to handle the completion of my land sale transaction and receive the balance of the purchase price of KSh 650,000. The buyer paid KSh 650,000 to the advocate's firm in August 2026. Since then, the advocate has withheld the funds and failed to remit the money to me despite repeated calls, WhatsApp messages, and a formal demand letter.



\[SOURCE: Mpesa\_And\_Bank\_Receipt.pdf | p.1]

Transaction Date: 14/08/2026. Amount Received by Law Firm Account: KES 650,000.00.

Reference: Land Sale Balance - Parcel Nyeri/Kiganjo/1142. Status: Completed / Cleared.

No subsequent remittance or statement of account has been issued to the complainant.





Dated 22/10/2026. Formal demand requesting release of KSh 650,000 withheld sale proceeds and a full statement of account within 14 days. No response received."""



result = client.predict(

&#x20;   submission\_stream=submission\_stream,

&#x20;   api\_name="/triage\_stream",

)

print(result)

```



\---



\## 4. What the Model Does \& Returns



The endpoint runs the workflow and citation logic and returns a JSON-compatible dictionary (`dict`) containing:



\* \*\*`advisory\_only`\*\* (`bool`): `true` — indicates advisory output requiring ACC officer review.

\* \*\*`category`\*\* (`str`): Advisory classification (such as `WITHHOLDING\_FUNDS`, `ISSUING\_DISHONOURED\_CHEQUE`, `FAILURE\_TO\_ACCOUNT`, `FAILURE\_TO\_RENDER\_SERVICES`, `FAILURE\_TO\_INFORM`, `REJECTED\_AT\_INTAKE`, or `WITHDRAWAL`).

\* \*\*`triage\_level`\*\* (`str`): Advisory urgency/queue level (such as `HIGH\_URGENCY`, `MEDIUM\_PRIORITY`, `STANDARD\_QUEUE`, `LOW\_URGENCY\_CLOSURE\_REVIEW`, or `INTAKE\_REJECTION\_REVIEW`).

\* \*\*`recommended\_action`\*\* (`str`): Advisory next workflow step (such as `QUEUE\_FOR\_INVESTIGATION\_AND\_IHADR\_ASSESSMENT`).

\* \*\*`confidence`\*\* (`float`): Advisory confidence score.

\* \*\*`explanation`\*\* (`str`): Summary explanation combining category, triage level, recommended action, reasons, and any missing-information flags.

\* \*\*`reasons`\*\* (`list\[str]`): Specific indicators/reasons supporting the advisory decision.

\* \*\*`missing\_information\_flags`\*\* (`list\[str]`): Flagged items such as missing ID/passport reference, missing signed consent/declaration, or missing proof of payment/financial record when funds are mentioned.

\* \*\*`evidence\_citations`\*\* (`list\[dict]`): Top matching excerpts from the submitted stream, each with `source` (`str`), `score` (`float`), and `excerpt` (`str`).

\* \*\*`legal\_citations`\*\* (`list\[dict]`): Top matching legal corpus excerpts, each with `source` (`str`), `score` (`float`), and `excerpt` (`str`).



\### Citation `source` Values



\* \*\*Evidence citations (`evidence\_citations\[].source`):\*\* Uses the `` tag preceding that chunk in `submission\_stream` (for example, `"Help\_Form\_Submission.txt | Section 1-3"`, `"Mpesa\_And\_Bank\_Receipt.pdf | p.1"`, `"Demand\_Letter\_Copy.pdf | p.1"`), or `"Submitted Text Stream"` if untagged.

\* \*\*Legal citations (`legal\_citations\[].source`):\*\* Drawn from the legal corpus indexed in the Space—such as `advocates\_act\_s53.txt (chunk N)` for \*\*Advocates Act (Cap. 16), Section 53\*\* / ACC jurisdiction notes, and `constitution\_kenya\_excerpts.txt (chunk N)` for \*\*Constitution of Kenya\*\* provisions (such as \*\*Article 47\*\* and \*\*Article 48\*\*), or fallback titles (`"Advocates Act (Cap. 16), Section 53"`, `"ACC Jurisdiction \& Intake Scope"`, `"Constitution of Kenya, Article 47"`, `"Constitution of Kenya, Article 48"`) when corpus files aren't loaded from `legal\_corpus/`.



\---



\## 5. Expected Response (JSON) for the Kiganjo Sample



```json

{

&#x20; "advisory\_only": true,

&#x20; "category": "WITHHOLDING\_FUNDS",

&#x20; "triage\_level": "HIGH\_URGENCY",

&#x20; "recommended\_action": "QUEUE\_FOR\_INVESTIGATION\_AND\_IHADR\_ASSESSMENT",

&#x20; "confidence": 0.8,

&#x20; "explanation": "Advisory assessment suggests category 'WITHHOLDING\_FUNDS' at triage level 'HIGH\_URGENCY' with recommended workflow step 'QUEUE\_FOR\_INVESTIGATION\_AND\_IHADR\_ASSESSMENT'. Submitted text indicates client funds or proceeds were withheld or not remitted. Key intake/supporting indicators appear present in the stream. Final classification, withdrawal/closure, or escalation remains subject to authorized ACC officer review.",

&#x20; "reasons": \[

&#x20;   "Submitted text indicates client funds or proceeds were withheld or not remitted."

&#x20; ],

&#x20; "missing\_information\_flags": \[],

&#x20; "evidence\_citations": \[

&#x20;   {

&#x20;     "source": "Help\_Form\_Submission.txt | Section 1-3",

&#x20;     "score": 0.7842,

&#x20;     "excerpt": "Complainant: Peter Kamau Kariuki, National ID No. 24891034, residing in Nyeri County. Signed consent and declaration attached. Respondent: Advocate at Kariuki \& Associates Advocates (Advocate). Nature of matter: Sale of agricultural parcel in Kiganjo/Mathira area and client funds received by the advocate on behalf of the complainant. Complaint summary: I instructed the advocate to handle the completion of my land sale transaction and receive the balance of the purchase price of KSh 650,000. The buyer paid KSh 650,000 to the advocate's firm in August 2026. Since then, the advocate has withheld the funds and failed to remit the money to me despite repeated calls, WhatsApp messages, and a formal demand letter."

&#x20;   },

&#x20;   {

&#x20;     "source": "Mpesa\_And\_Bank\_Receipt.pdf | p.1",

&#x20;     "score": 0.7519,

&#x20;     "excerpt": "Transaction Date: 14/08/2026. Amount Received by Law Firm Account: KES 650,000.00. Reference: Land Sale Balance - Parcel Nyeri/Kiganjo/1142. Status: Completed / Cleared. No subsequent remittance or statement of account has been issued to the complainant."

&#x20;   },

&#x20;   {

&#x20;     "source": "Demand\_Letter\_Copy.pdf | p.1",

&#x20;     "score": 0.7104,

&#x20;     "excerpt": "Dated 22/10/2026. Formal demand requesting release of KSh 650,000 withheld sale proceeds and a full statement of account within 14 days. No response received."

&#x20;   }

&#x20; ],

&#x20; "legal\_citations": \[

&#x20;   {

&#x20;     "source": "advocates\_act\_s53.txt (chunk 1)",

&#x20;     "score": 0.6921,

&#x20;     "excerpt": "The Complaints Commission receives and investigates complaints of professional misconduct against advocates, promotes reconciliation or amicable settlement where appropriate, allows/records withdrawal where applicable, dismisses non-meritorious matters, or refers serious matters."

&#x20;   },

&#x20;   {

&#x20;     "source": "constitution\_kenya\_excerpts.txt (chunk 1)",

&#x20;     "score": 0.6318,

&#x20;     "excerpt": "Every person has the right to administrative action that is expeditious, efficient, lawful, reasonable, and procedurally fair."

&#x20;   },

&#x20;   {

&#x20;     "source": "constitution\_kenya\_excerpts.txt (chunk 2)",

&#x20;     "score": 0.6045,

&#x20;     "excerpt": "The State shall ensure access to justice for all persons."

&#x20;   }

&#x20; ]

}

```



\---



\## 6. Frontend Display Planning



| JSON Key | Type | Frontend Usage |

|---|---|---|

| `advisory\_only` | `bool` | Render an advisory / officer-review disclaimer banner when `true`. |

| `category` | `str` | Display primary intake/misconduct category badge. |

| `triage\_level` | `str` | Display urgency / queue badge. |

| `recommended\_action` | `str` | Display suggested workflow step / routing action. |

| `confidence` | `float` | Display advisory confidence value/meter. |

| `explanation` | `str` | Display main summary narrative for the officer. |

| `reasons` | `list\[str]` | Render bulleted list of supporting rule/indicator reasons. |

| `missing\_information\_flags` | `list\[str]` | Render alerts/checklist items for any missing intake or supporting details. |

| `evidence\_citations` | `list\[dict]` | Render `excerpt` cards tagged with `source` (file/section name) and relevance `score`. |

| `legal\_citations` | `list\[dict]` | Render statutory/constitutional reference cards (`source`, `excerpt`, `score`). |

