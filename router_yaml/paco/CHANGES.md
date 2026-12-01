# PACO router YAML changes

| File | Action | What and why |
|---|---|---|
| segw (1).yaml | REMOVE | duplicate empty stub for product segw (segw.yaml is the real one) |
| ausf.yaml | RENAME | 'ausf_1.yaml' -> 'ausf.yaml' (no spaces/suffixes in file names) |
| epdg.yaml | RENAME | 'epdg_1.yaml' -> 'epdg.yaml' (no spaces/suffixes in file names) |
| mme.yaml | RENAME | 'mme 1.yaml' -> 'mme.yaml' (no spaces/suffixes in file names) |
| pcf.yaml | RENAME | 'pcf 1.yaml' -> 'pcf.yaml' (no spaces/suffixes in file names) |
| ausf.yaml | MODIFY | 10 symptoms converted to the generated schema {text, scn, self}; signals/src kept as comments |
| epdg.yaml | MODIFY | 12 symptoms converted to the generated schema {text, scn, self}; signals/src kept as comments |
| media_engine.yaml | MODIFY | 15 symptoms converted to the generated schema {text, scn, self}; signals/src kept as comments |
| media_engine.yaml | MODIFY | na was a list (generated files use a mapping of intents); notes moved to comments, na: {} |
| segw.yaml | MODIFY | 13 symptoms converted to the generated schema {text, scn, self}; signals/src kept as comments |
| segw.yaml | MODIFY | na was a list (generated files use a mapping of intents); notes moved to comments, na: {} |
| provgw.yaml | MODIFY | 9 symptoms converted to the generated schema {text, scn, self}; signals/src kept as comments |
| provgw.yaml | MODIFY | na was a list (generated files use a mapping of intents); notes moved to comments, na: {} |
| peer_vnf.yaml | MODIFY | 14 symptoms converted to the generated schema {text, scn, self}; signals/src kept as comments |
| peer_vnf.yaml | MODIFY | na was a list (generated files use a mapping of intents); notes moved to comments, na: {} |
| epdg.yaml | MODIFY | EID_MAX_SA_CAPACITY_REACHED: bare false: owned by segw.yaml (SeGW alarm guide) |
| epdg.yaml | MODIFY | EID_UAG_MISSING_P_CSCF_ADDRESS_CONFIG: bare false: EID_UAG_* = shared UAG platform (uag -> ims) [VERIFY] |
| amf.yaml | MODIFY | REMOVE 10 VCM_* counters (platform library counters, already in paco_common with bare:true) |
| amf.yaml | MODIFY | ADD full-name alias |
| amf.yaml | MODIFY | kpi_topics prefixed with 'amf' ('registration' is also a SIP/IMS word, 'handover' a RAN word) |
| amf.yaml | MODIFY | doc_topics prefixed with 'amf' |
| amf.yaml | MODIFY | symptom text made 5G/AMF-specific (IMS also has 'registration failures') |
| amf.yaml | MODIFY | Fault_Amf-Mvnr_N2LinkDown: bare true: product name is inside the alarm name; human prefixed |
| amf.yaml | MODIFY | N26ThrottlingThresholdBreach: bare true: N26 exists only between AMF and MME |
| amf.yaml | MODIFY | SliceManagementServiceUnavailable: human prefixed (name stays bare:false, it is generic) |
| paco_common.yaml | REMOVE | 23 TRL_EVENT_* counters (MME procedure events) moved to mme.yaml |
| mme.yaml | ADD | 23 TRL_EVENT_* counters moved in from paco_common |
| mme.yaml | MODIFY | ADD full-name alias |
| mme.yaml | MODIFY | kpi_topics prefixed with 'mme' ('handover success rate' alone is a RAN phrase) |
| mme.yaml | MODIFY | doc_topics prefixed with 'mme' |
| mme.yaml | MODIFY | Fault_Mme-Mvnr_SgsapVlrUnavailable: bare true: product name inside alarm name |
| mme.yaml | MODIFY | Fault_MMEAM-Mavenir_SctpAssocDown: bare true: product name inside alarm name |
| smf.yaml | MODIFY | ADD full-name alias and 'smf combo' (design name) |
| smf.yaml | MODIFY | kpi_topics prefixed ('session establishment' is also SIP wording) |
| smf.yaml | MODIFY | doc_topics prefixed |
| smf.yaml | MODIFY | Fault_Smf-Mvnr_IPPoolExhaust: bare true: product name inside alarm name |
| smf.yaml | MODIFY | Fault_Smf-Mvnr_UdmLinkDown: bare true: product name inside alarm name (AUSF has its own UdmLinkDown) |
| upf.yaml | MODIFY | ADD full-name alias and 'upf combo' (design name) |
| upf.yaml | MODIFY | kpi_topics prefixed (Media Engine, SeGW and RAN also have packet drop/throughput) |
| upf.yaml | MODIFY | doc_topics prefixed (Media Engine also has BGP) |
| upf.yaml | MODIFY | REMOVE config_object 'interface' (matches almost any question) |
| upf.yaml | MODIFY | REMOVE 'symptom' that is a tool precondition, not a symptom |
| upf.yaml | MODIFY | Fault_Upf-Mvnr_UpfBGPNeighbourDown: bare true: product name inside alarm name |
| upf.yaml | MODIFY | Fault_Upf-Mvnr_DataPlaneInterfaceDown: bare true: product name inside alarm name |
| upf.yaml | MODIFY | Fault_Upf-Mvnr_K8sApiLinkDown: bare true: product name inside alarm name |
| udm.yaml | MODIFY | ADD full-name alias |
| udm.yaml | MODIFY | ADD interface Nudm (service-based name) |
| udm.yaml | MODIFY | ADD Nudm to bare_interfaces |
| udm.yaml | MODIFY | kpi_topics: bare 'authentication' pulled AUSF/UDM rows to IMS (64 IMS queries); prefixed and split by service |
| udm.yaml | MODIFY | doc_topics: replaced bare 'authentication'; added SUPI/SUCI (SUPI rows were 9/10 wrong) |
| udm.yaml | MODIFY | ADD 3 UDM failure symptoms (existing ones were all Prometheus monitoring) |
| udm.yaml | MODIFY | Fault_Udm-Mvnr_PrometheusLinkDown: bare true: product name inside alarm name |
| udr.yaml | MODIFY | ADD full-name alias |
| udr.yaml | MODIFY | ADD Nudr interface and kpi_topics (from its own components and OSD counters) |
| udr.yaml | MODIFY | ADD Nudr to bare_interfaces (PACO-only term in the run) |
| udr.yaml | MODIFY | Fault_Udr-Mvnr_NrfLinkDown: bare true: product name inside alarm name |
| udr.yaml | MODIFY | Fault_Udr-Mvnr_PrometheusLinkDown: bare true: product name inside alarm name |
| udsf.yaml | MODIFY | ADD full-name alias |
| udsf.yaml | MODIFY | ADD interfaces N18/Nudsf (TS 23.501) and kpi_topics from its counters [VERIFY timer service = tscoor/tsman] |
| udsf.yaml | MODIFY | REMOVE na interface.link (interfaces now known) |
| udsf.yaml | ADD | bare_interfaces N18, Nudsf |
| udsf.yaml | MODIFY | Fault_Udsf-Mvnr-CouchbaseServiceConnectionDown: bare true: product name inside alarm name; human prefixed ('couchbase' alone pulls to platform/mde) |
| pcf.yaml | MODIFY | ADD aliases incl. PCRF (4G name; was an unanchored term in the no-product group) |
| pcf.yaml | MODIFY | ADD Npcf/Gx/Rx interfaces and kpi_topics (from its own PCFAM_/PCFSM_/NBSF counters) |
| pcf.yaml | MODIFY | ADD Npcf to bare_interfaces |
| nrf.yaml | MODIFY | ADD full-name aliases |
| nssf.yaml | MODIFY | ADD full-name alias |
| nssf.yaml | MODIFY | ADD kpi_topics from its components |
| sepp.yaml | MODIFY | ADD full-name alias (SEPP rows were 34.6% wrong) |
| sepp.yaml | MODIFY | ADD kpi_topics from 3GPP TS 29.573 (no counter names in catalog yet) |
| paco_common.yaml | MODIFY | 14 KAFKA_\w+ set bare:false (generic Kafka client counter: kafka rows went to platform 14 times) |
| paco_common.yaml | MODIFY | 4 CONFIG_\w+_REQ_TOTAL set bare:false (generic config-agent counter: 'configuration' pulls to cms (242 CMS queries)) |
| paco_common.yaml | MODIFY | 2 OPERATION_REGISTER_\w+ set bare:false (generic config-agent counter) |
