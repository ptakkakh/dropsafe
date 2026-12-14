"""Run against the actual Devnet build, without a network connection."""
from base64 import b64decode
from json import loads
from subprocess import check_output
from solders.litesvm import LiteSVM
from solders.transaction import Transaction
from solders.transaction_metadata import FailedTransactionMetadata
from solders.pubkey import Pubkey

vm = LiteSVM().with_mainnet_features()
fixtures = loads(check_output(["node", "chain/tests/timelock.mjs", str(vm.latest_blockhash())]))
key = lambda name: Pubkey.from_string(fixtures[name])
vm.add_program_from_file(key("program"), "chain/artifacts/dropsafe-devnet.so")
vm.airdrop(key("owner"), 2_000_000_000)
setup, init, unauthorized, sweep, request, execute = [
    Transaction.from_bytes(b64decode(raw)) for raw in fixtures["transactions"]
]

def send(tx):
    result = vm.send_transaction(tx)
    assert not isinstance(result, FailedTransactionMetadata), result

def balance():
    return int.from_bytes(vm.get_account(key("pocket")).data[64:72], "little")

send(setup)
send(init)
assert isinstance(vm.simulate_transaction(unauthorized), FailedTransactionMetadata)
send(sweep)
assert balance() == 100
send(request)
clock = vm.get_clock()
clock.unix_timestamp += 259199
vm.set_clock(clock)
result = vm.simulate_transaction(execute)
assert isinstance(result, FailedTransactionMetadata) and "Locked" in str(result), result
assert balance() == 100
clock.unix_timestamp += 1
vm.set_clock(clock)
send(execute)
assert balance() == 1000
print("PASS: unauthorized keeper blocked, sweep, locked at 71:59:59, paid at 72:00:00")
