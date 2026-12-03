#!/usr/bin/env python3
"""Re-extract rules from the ZATCA SDK 3.4.8 compiled schematron (SchXslt output, *.xsl).

The SDK executes the xsl:if guard around each svrl:failed-assert. The `test`
attribute inside the failed-assert is only what gets printed in the report, and it
can differ from the guard. This script keeps both:

  failsWhen    the executed guard (the rule fails when this is true)
  assertTest   the published assertion text (what the report claims was checked)
  gates        outer xsl:if / xsl:for-each wrappers (when the rule applies at all)
  context      template match the rule runs under
  differs      true when failsWhen is not simply not(assertTest)

Usage: extract.py FILE.xsl [FILE.xsl ...] > raw-rules.json
"""
import re, sys, json
from xml.etree import ElementTree as ET
XSL = '{http://www.w3.org/1999/XSL/Transform}'
SVRL = '{http://purl.oclc.org/dsdl/svrl}'

def norm(s):
    return re.sub(r'\s+', '', s or '')

out = []
for path in sys.argv[1:]:
    tree = ET.parse(path)
    parent = {c: p for p in tree.iter() for c in p}
    for xif in tree.iter(XSL + 'if'):
        fa = xif.find(SVRL + 'failed-assert')
        if fa is None:
            continue
        t = fa.find(XSL + 'attribute')
        text = fa.find(SVRL + 'text')
        gates, tpl, node = [], None, xif
        while node in parent:
            node = parent[node]
            if node.tag == XSL + 'if':
                gates.append(re.sub(r'\s+', ' ', node.get('test')).strip())
            elif node.tag == XSL + 'for-each':
                gates.append('for-each ' + node.get('select'))
            elif node.tag == XSL + 'template':
                tpl = node
                break
        guard = re.sub(r'\s+', ' ', xif.get('test')).strip()
        assert_test = re.sub(r'\s+', ' ', t.text).strip() if t is not None and t.text else None
        g, a = norm(guard), norm(assert_test)
        differs = not (g == 'not(' + a + ')' or g == 'not((' + a + '))' or g == 'not(' + a + ')')
        out.append(dict(
            id=fa.get('id'), flag=fa.get('flag'), file=path.split('/')[-1],
            category=fa.findtext(SVRL + 'message-category'),
            text=re.sub(r'\s+', ' ', ''.join(text.itertext())).strip() if text is not None else None,
            context=tpl.get('match') if tpl is not None else None,
            gates=list(reversed(gates)), failsWhen=guard, assertTest=assert_test, differs=differs))
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
