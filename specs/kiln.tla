---------------------------- MODULE kiln ----------------------------
(***************************************************************************)
(* Simplified model of Kiln's two-round voting for a single slot.         *)
(* Checks the safety property: two different blocks are never both        *)
(* finalized unless validators holding more than 1/3 of stake            *)
(* double-vote (which is slashable).                                      *)
(*                                                                         *)
(* Model check with TLC: Validators = {v1,v2,v3,v4}, Byz = {v4},          *)
(* Blocks = {b1,b2}. Stake is uniform, so the quorum is any 3 of 4.       *)
(***************************************************************************)
EXTENDS FiniteSets, Naturals

CONSTANTS Validators, Byz, Blocks

ASSUME Byz \subseteq Validators
ASSUME 3 * Cardinality(Byz) < Cardinality(Validators)

Honest == Validators \ Byz
IsQuorum(S) == 3 * Cardinality(S) > 2 * Cardinality(Validators)

VARIABLES notarize, finalize   \* notarize[v] / finalize[v]: set of blocks v voted for

vars == <<notarize, finalize>>

Init ==
  /\ notarize = [v \in Validators |-> {}]
  /\ finalize = [v \in Validators |-> {}]

Notarized(b) == IsQuorum({v \in Validators : b \in notarize[v]})
Finalized(b) == IsQuorum({v \in Validators : b \in finalize[v]})

\* Honest validators notarize at most one block per slot.
HonestNotarize(v, b) ==
  /\ v \in Honest
  /\ notarize[v] = {}
  /\ notarize' = [notarize EXCEPT ![v] = {b}]
  /\ UNCHANGED finalize

\* Honest validators finalize only a notarized block they notarized themselves.
HonestFinalize(v, b) ==
  /\ v \in Honest
  /\ Notarized(b)
  /\ notarize[v] = {b}
  /\ finalize[v] = {}
  /\ finalize' = [finalize EXCEPT ![v] = {b}]
  /\ UNCHANGED notarize

\* Byzantine validators may vote for anything, any number of times.
ByzVote(v, b) ==
  /\ v \in Byz
  /\ \/ /\ notarize' = [notarize EXCEPT ![v] = @ \cup {b}] /\ UNCHANGED finalize
     \/ /\ finalize' = [finalize EXCEPT ![v] = @ \cup {b}] /\ UNCHANGED notarize

Next == \E v \in Validators, b \in Blocks :
          HonestNotarize(v, b) \/ HonestFinalize(v, b) \/ ByzVote(v, b)

Spec == Init /\ [][Next]_vars

TypeOK ==
  /\ notarize \in [Validators -> SUBSET Blocks]
  /\ finalize \in [Validators -> SUBSET Blocks]

\* Safety: at most one block is finalized in the slot.
Safety == \A b1, b2 \in Blocks : (Finalized(b1) /\ Finalized(b2)) => b1 = b2

THEOREM Spec => [](TypeOK /\ Safety)
=============================================================================
