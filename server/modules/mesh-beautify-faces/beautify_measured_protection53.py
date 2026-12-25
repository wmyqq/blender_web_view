"""Public source-only fail-closed placeholder for private native protection.

The real independently measured layout/resource reference and its qualified
reader are held only in the separate local evidence candidate. This source
distribution neither embeds, discovers, reads nor accepts that reference.
A future specifically authorized, independently verified local integration
must replace the whole private qualification layer; no flag or caller value
can activate this placeholder.
"""
from beautify_native_contract import Refused

def private_reference_available():
    return False

def unavailable(*_args, **_kwargs):
    raise Refused('private native protection reference unavailable in source-only distribution')

reference=unavailable
validate_paint_freestyle=unavailable
capture_paint_freestyle=unavailable
paint_and_freestyle=unavailable
validate_layout=unavailable
capture_measured_layout=unavailable
