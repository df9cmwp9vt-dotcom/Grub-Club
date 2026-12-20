"""Draft standalone concurrency test. Run only inside disposable local DB container.
Requires psycopg 3 and an explicitly supplied local DSN. Never use hosted data.
"""
import os
import time
from concurrent.futures import ThreadPoolExecutor
import psycopg

dsn = os.environ["QP_DISPOSABLE_DSN"]
marker = os.environ["QP_DISPOSABLE_MARKER"]
student = "00000000-0000-4000-8000-000000000091"
parent = "00000000-0000-4000-8000-000000000092"
digest = bytes.fromhex("91" * 32)
redeem = "select qp_family_private.redeem_invitation(%s,%s)"

def check(condition, message):
    if not condition:
        raise AssertionError(message)

def connect():
    return psycopg.connect(dsn, connect_timeout=5,
        options="-c statement_timeout=15000 -c lock_timeout=10000 -c idle_in_transaction_session_timeout=20000")

def main():
    check(os.environ.get("QP_DISPOSABLE_CONFIRM") == "yes", "Disposable database confirmation required")
    with connect() as admin:
        host = admin.info.host
        check(host in ("localhost", "127.0.0.1", "::1") or host.startswith("/"), "Local database only")
        check(admin.execute("select current_setting('qp.disposable_marker', true)").fetchone()[0] == marker and len(marker) >= 32, "Disposable stack marker mismatch")
        admin.execute("insert into auth.users(id,email) values (%s,%s),(%s,%s)",
                      (student,"race-student@example.invalid",parent,"race-parent@example.invalid"))
        admin.execute("set local role service_role")
        check(admin.execute("select qp_family_private.issue_invitation(%s,%s,%s,true,false)",
                            (digest,student,parent)).fetchone()[0], "fixture issue")
    try:
        with connect() as a, connect() as b, connect() as observer:
            a.execute("set local role service_role")
            b.execute("set local role service_role")
            a_pid, b_pid = a.info.backend_pid, b.info.backend_pid
            check(a.execute(redeem,(digest,parent)).fetchone()[0], "first redemption")
            with ThreadPoolExecutor(max_workers=1) as pool:
                future = pool.submit(lambda: b.execute(redeem,(digest,parent)).fetchone()[0])
                try:
                    deadline = time.monotonic() + 5
                    blocked = False
                    while time.monotonic() < deadline and not future.done():
                        if observer.execute("select %s = any(pg_blocking_pids(%s))",
                                            (a_pid,b_pid)).fetchone()[0]:
                            blocked = True
                            break
                        time.sleep(0.1)
                    check(blocked, "second redemption must demonstrably wait for first")
                    a.commit()
                    check(future.result(timeout=12) is False, "second redemption rejected")
                    b.commit()
                finally:
                    a.rollback()
            check(observer.execute("select count(*) from public.family_links where student_id=%s and parent_id=%s and share_groceries and not share_plans",
                                   (student,parent)).fetchone()[0] == 1, "one exact-scope link")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and consumed_at is not null and cancelled_at is null",
                                   (digest,)).fetchone()[0] == 1, "token consumed once")
        print("PASS: duplicate redemption overlap and final state")
    finally:
        with connect() as admin:
            admin.execute("delete from auth.users where id in (%s,%s)",(student,parent))


def revoke_first():
    # Separate fixture from the duplicate-redemption case.
    with connect() as admin:
        check(admin.execute("select current_setting('qp.disposable_marker', true)").fetchone()[0] == marker, "marker mismatch")
        admin.execute("insert into auth.users(id,email) values (%s,%s),(%s,%s)",
                      (student,"race-student@example.invalid",parent,"race-parent@example.invalid"))
        admin.execute("set local role service_role")
        check(admin.execute("select qp_family_private.issue_invitation(%s,%s,%s,true,false)",
                            (digest,student,parent)).fetchone()[0], "fixture issue")
    try:
        with connect() as a, connect() as b, connect() as observer:
            a.execute("set local role authenticated")
            a.execute("select set_config('request.jwt.claim.sub',%s,true)", (student,))
            b.execute("set local role service_role")
            a.execute("select public.revoke_family_link(%s,%s)", (student,parent))
            with ThreadPoolExecutor(max_workers=1) as pool:
                future = pool.submit(lambda: b.execute(redeem,(digest,parent)).fetchone()[0])
                try:
                    deadline = time.monotonic() + 5
                    blocked = False
                    while time.monotonic() < deadline and not future.done():
                        if observer.execute("select %s = any(pg_blocking_pids(%s))",
                                            (a.info.backend_pid,b.info.backend_pid)).fetchone()[0]:
                            blocked = True
                            break
                        time.sleep(0.1)
                    check(blocked, "redemption must wait for revocation")
                    a.commit()
                    check(future.result(timeout=12) is False, "cancelled invitation rejected")
                    b.commit()
                finally:
                    a.rollback()
            check(observer.execute("select count(*) from public.family_links where student_id=%s and parent_id=%s",
                                   (student,parent)).fetchone()[0] == 0, "no restored link")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and cancelled_at is not null and consumed_at is null",
                                   (digest,)).fetchone()[0] == 1, "token cancelled, not consumed")
        print("PASS: revoke-first overlap and final state")
    finally:
        with connect() as admin:
            admin.execute("delete from auth.users where id in (%s,%s)",(student,parent))

def redeem_first():
    # Separate fixture from the duplicate-redemption case.
    with connect() as admin:
        check(admin.execute("select current_setting('qp.disposable_marker', true)").fetchone()[0] == marker, "marker mismatch")
        admin.execute("insert into auth.users(id,email) values (%s,%s),(%s,%s)",
                      (student,"race-student@example.invalid",parent,"race-parent@example.invalid"))
        admin.execute("set local role service_role")
        check(admin.execute("select qp_family_private.issue_invitation(%s,%s,%s,true,false)",
                            (digest,student,parent)).fetchone()[0], "fixture issue")
    try:
        with connect() as a, connect() as b, connect() as observer:
            a.execute("set local role service_role")
            b.execute("set local role authenticated")
            b.execute("select set_config('request.jwt.claim.sub',%s,true)", (student,))
            check(a.execute(redeem,(digest,parent)).fetchone()[0], "first redemption")
            with ThreadPoolExecutor(max_workers=1) as pool:
                future = pool.submit(lambda: b.execute("select public.revoke_family_link(%s,%s)", (student,parent)).fetchone())
                try:
                    deadline = time.monotonic() + 5
                    blocked = False
                    while time.monotonic() < deadline and not future.done():
                        if observer.execute("select %s = any(pg_blocking_pids(%s))",
                                            (a.info.backend_pid,b.info.backend_pid)).fetchone()[0]:
                            blocked = True
                            break
                        time.sleep(0.1)
                    check(blocked, "revocation must wait for redemption")
                    a.commit()
                    future.result(timeout=12)
                    b.commit()
                finally:
                    a.rollback()
            check(observer.execute("select count(*) from public.family_links where student_id=%s and parent_id=%s",
                                   (student,parent)).fetchone()[0] == 0, "redeemed link removed")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and consumed_at is not null",
                                   (digest,)).fetchone()[0] == 1, "token remains consumed")
        print("PASS: redeem-first overlap and final state")
    finally:
        with connect() as admin:
            admin.execute("delete from auth.users where id in (%s,%s)",(student,parent))

def rollback_first():
    # Separate fixture from the duplicate-redemption case.
    with connect() as admin:
        check(admin.execute("select current_setting('qp.disposable_marker', true)").fetchone()[0] == marker, "marker mismatch")
        admin.execute("insert into auth.users(id,email) values (%s,%s),(%s,%s)",
                      (student,"race-student@example.invalid",parent,"race-parent@example.invalid"))
        admin.execute("set local role service_role")
        check(admin.execute("select qp_family_private.issue_invitation(%s,%s,%s,true,false)",
                            (digest,student,parent)).fetchone()[0], "fixture issue")
    try:
        with connect() as a, connect() as b, connect() as observer:
            a.execute("set local role service_role")
            b.execute("set local role service_role")
            check(a.execute(redeem,(digest,parent)).fetchone()[0], "first redemption")
            with ThreadPoolExecutor(max_workers=1) as pool:
                future = pool.submit(lambda: b.execute(redeem,(digest,parent)).fetchone()[0])
                try:
                    deadline = time.monotonic() + 5
                    blocked = False
                    while time.monotonic() < deadline and not future.done():
                        if observer.execute("select %s = any(pg_blocking_pids(%s))",
                                            (a.info.backend_pid,b.info.backend_pid)).fetchone()[0]:
                            blocked = True
                            break
                        time.sleep(0.1)
                    check(blocked, "second redemption must wait for uncommitted redemption")
                    a.rollback()
                    check(future.result(timeout=12) is True, "redemption succeeds after rollback")
                    b.commit()
                finally:
                    a.rollback()
            check(observer.execute("select count(*) from public.family_links where student_id=%s and parent_id=%s and share_groceries and not share_plans",
                                   (student,parent)).fetchone()[0] == 1, "one exact-scope link after rollback")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and consumed_at is not null and cancelled_at is null",
                                   (digest,)).fetchone()[0] == 1, "token consumed by committed redemption")
        print("PASS: rollback-first overlap and final state")
    finally:
        with connect() as admin:
            admin.execute("delete from auth.users where id in (%s,%s)",(student,parent))

def replacement_first():
    replacement = bytes.fromhex('93' * 32)
    # Separate fixture from the duplicate-redemption case.
    with connect() as admin:
        check(admin.execute("select current_setting('qp.disposable_marker', true)").fetchone()[0] == marker, "marker mismatch")
        admin.execute("insert into auth.users(id,email) values (%s,%s),(%s,%s)",
                      (student,"race-student@example.invalid",parent,"race-parent@example.invalid"))
        admin.execute("set local role service_role")
        check(admin.execute("select qp_family_private.issue_invitation(%s,%s,%s,true,false)",
                            (digest,student,parent)).fetchone()[0], "fixture issue")
    try:
        with connect() as a, connect() as b, connect() as observer:
            a.execute("set local role service_role")
            b.execute("set local role service_role")
            check(a.execute("select qp_family_private.issue_invitation(%s,%s,%s,false,true)", (replacement,student,parent)).fetchone()[0], "replacement issuance")
            with ThreadPoolExecutor(max_workers=1) as pool:
                future = pool.submit(lambda: b.execute(redeem,(digest,parent)).fetchone()[0])
                try:
                    deadline = time.monotonic() + 5
                    blocked = False
                    while time.monotonic() < deadline and not future.done():
                        if observer.execute("select %s = any(pg_blocking_pids(%s))",
                                            (a.info.backend_pid,b.info.backend_pid)).fetchone()[0]:
                            blocked = True
                            break
                        time.sleep(0.1)
                    check(blocked, "old redemption must wait for replacement")
                    a.commit()
                    check(future.result(timeout=12) is False, "old redemption rejected after replacement")
                    b.commit()
                finally:
                    a.rollback()
            check(observer.execute("select count(*) from public.family_links where student_id=%s and parent_id=%s ",
                                   (student,parent)).fetchone()[0] == 0, "no link from old invitation")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and consumed_at is null and cancelled_at is not null",
                                   (digest,)).fetchone()[0] == 1, "old token cancelled")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and consumed_at is null and cancelled_at is null", (replacement,)).fetchone()[0] == 1, "replacement remains pending")
            with connect() as replacement_session:
                replacement_session.execute("set local role service_role")
                check(replacement_session.execute(redeem,(replacement,parent)).fetchone()[0] is True,
                      "replacement redemption succeeds")
            check(observer.execute("select count(*) from public.family_links where student_id=%s and parent_id=%s and share_plans and not share_groceries",
                                   (student,parent)).fetchone()[0] == 1, "replacement grants only new scopes")
            check(observer.execute("select count(*) from public.family_links where student_id=%s and parent_id=%s",
                                   (student,parent)).fetchone()[0] == 1, "exactly one replacement link")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and consumed_at is not null and cancelled_at is null",
                                   (replacement,)).fetchone()[0] == 1, "replacement consumed")
            check(observer.execute("select count(*) from qp_family_private.invitations where token_digest=%s and consumed_at is null and cancelled_at is not null",
                                   (digest,)).fetchone()[0] == 1, "old token remains cancelled")
        print("PASS: replacement-first overlap and final state")
    finally:
        with connect() as admin:
            admin.execute("delete from auth.users where id in (%s,%s)",(student,parent))


def independent_students():
    other = "00000000-0000-4000-8000-000000000093"
    other_digest = bytes.fromhex("94" * 32)
    with connect() as admin:
        check(admin.execute("select current_setting('qp.disposable_marker', true)").fetchone()[0] == marker, "marker mismatch")
        admin.execute("insert into auth.users(id,email) values (%s,%s),(%s,%s),(%s,%s)",
                      (student,"race-student@example.invalid",parent,"race-parent@example.invalid",other,"race-other@example.invalid"))
        admin.execute("set local role service_role")
        for token, who, groceries, plans in ((digest,student,True,False),(other_digest,other,False,True)):
            check(admin.execute("select qp_family_private.issue_invitation(%s,%s,%s,%s,%s)",
                                (token,who,parent,groceries,plans)).fetchone()[0], "fixture issue")
    try:
        with connect() as a, connect() as b, connect() as observer:
            a.execute("set local role service_role")
            b.execute("set local role service_role")
            b.execute("set local lock_timeout = '2s'")
            check(a.execute(redeem,(digest,parent)).fetchone()[0], "first student redemption")
            # A remains uncommitted throughout B's redemption and commit.
            check(b.execute(redeem,(other_digest,parent)).fetchone()[0], "independent student redemption")
            b.commit()
            check(observer.execute("select count(*) from public.family_links where parent_id=%s and student_id=%s and share_plans and not share_groceries",
                                   (parent,other)).fetchone()[0] == 1, "second student exact scope visible")
            check(observer.execute("select count(*) from public.family_links where parent_id=%s and student_id=%s",
                                   (parent,student)).fetchone()[0] == 0, "first transaction still uncommitted")
            a.commit()
            check(observer.execute("select count(*) from public.family_links where parent_id=%s and student_id=%s and share_groceries and not share_plans",
                                   (parent,student)).fetchone()[0] == 1, "first student exact scope visible")
            check(observer.execute("select count(*) from public.family_links where parent_id=%s",
                                   (parent,)).fetchone()[0] == 2, "exactly two links")
        print("PASS: independent students sharing one parent")
    finally:
        with connect() as admin:
            admin.execute("delete from auth.users where id in (%s,%s,%s)",(student,parent,other))

if __name__ == "__main__":
    main()
    revoke_first()
    redeem_first()
    rollback_first()
    replacement_first()
    independent_students()
