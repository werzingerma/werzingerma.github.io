"""Compare work distribution and retained events against real NATS JetStream."""
import asyncio
import json
import sqlite3
from contextlib import closing

import nats
from nats.js.api import AckPolicy, ConsumerConfig, DeliverPolicy, DiscardPolicy, RetentionPolicy

from broker import local_broker


def save_job(db, msg):
    job = json.loads(msg.data)
    with db:
        inserted = db.execute(
            "INSERT INTO jobs VALUES (?, ?) ON CONFLICT(release_id) DO NOTHING",
            (job["release_id"], job["units"]),
        ).rowcount
    return inserted


async def work_queue(url, js, db):
    await js.add_stream(name="JOBS", subjects=["shipping.create"],
                        retention=RetentionPolicy.WORK_QUEUE)
    await js.add_consumer("JOBS", ConsumerConfig(
        durable_name="warehouse", ack_policy=AckPolicy.EXPLICIT, ack_wait=1,
    ))
    await js.publish("shipping.create", b'{"release_id":"A-42/1:1","units":6}')
    db.execute("CREATE TABLE jobs (release_id TEXT PRIMARY KEY, units INTEGER)")

    # Worker A commits, then loses its connection without acknowledging the job.
    async with await nats.connect(url) as client:
        a = await client.jetstream().pull_subscribe_bind("warehouse", "JOBS")
        [first] = await a.fetch(1, timeout=5)
        inserted = save_job(db, first)
        assert inserted == 1

    b = await js.pull_subscribe_bind("warehouse", "JOBS")
    [retry] = await b.fetch(1, timeout=5)
    assert retry.metadata.sequence.stream == first.metadata.sequence.stream
    assert retry.metadata.num_delivered == 2
    inserted = save_job(db, retry)
    assert inserted == 0
    await retry.ack_sync()
    rows = db.execute("SELECT * FROM jobs").fetchall()
    assert rows == [("A-42/1:1", 6)]
    remaining = (await js.stream_info("JOBS")).state.messages
    assert remaining == 0
    print(f"Queue: 2 deliveries, {len(rows)} job, {remaining} remaining")


async def report(js, name):
    sub = await js.pull_subscribe("shipping.sent", durable=name, stream="EVENTS",
                                  config=ConsumerConfig(deliver_policy=DeliverPolicy.ALL))
    messages = await sub.fetch(2, timeout=5)
    parcels = []
    for msg in messages:
        parcel = json.loads(msg.data)
        parcels.append(parcel)
        await msg.ack_sync()
    ids = [p["parcel"] for p in parcels]
    total = sum(p["units"] for p in parcels)
    print(f"{name}: {ids}, {total} units")
    return ids, total


async def event_stream(js):
    await js.add_stream(name="EVENTS", subjects=["shipping.sent"],
                        retention=RetentionPolicy.LIMITS, max_msgs=2,
                        discard=DiscardPolicy.OLD)
    await js.publish("shipping.sent", b'{"parcel":"P1","order":"A-42","units":4}')
    await js.publish("shipping.sent", b'{"parcel":"P2","order":"A-42","units":2}')
    first = await report(js, "history")
    assert first == (["P1", "P2"], 6)
    assert (await js.stream_info("EVENTS")).state.messages == 2

    # A new consumer starts after history acknowledged both messages.
    replay = await report(js, "analytics")
    assert replay == first
    await js.publish("shipping.sent", b'{"parcel":"P3","order":"B-17","units":3}')
    limited = await report(js, "rebuild")
    assert limited == (["P2", "P3"], 5)


async def main():
    async with local_broker() as url:
        async with await nats.connect(url) as client:
            js = client.jetstream()
            with closing(sqlite3.connect(":memory:")) as db:
                await work_queue(url, js, db)
            await event_stream(js)


if __name__ == "__main__":
    asyncio.run(main())
