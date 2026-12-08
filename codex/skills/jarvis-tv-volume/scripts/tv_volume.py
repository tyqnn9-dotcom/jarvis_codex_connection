"""Use the living-room TV's MiLink remote and DLNA volume readback."""

import argparse
import os
from ipaddress import IPv4Address
from socket import AF_INET, SOCK_DGRAM, create_connection, socket
from struct import pack
from time import monotonic, sleep
from urllib.parse import urljoin, urlsplit
from urllib.request import ProxyHandler, Request, build_opener
from xml.etree import ElementTree as ET


TV_NAME = "客厅的Redmi 智能电视 A65 2025款"
LAST_KNOWN = os.environ.get("JARVIS_TV_DESCRIPTION_URL")
HTTP = build_opener(ProxyHandler({}))


def description(location):
    with HTTP.open(location, timeout=0.8) as response:
        root = ET.fromstring(response.read())
    device = root.find(".//{*}device")
    if device is None or device.findtext("{*}friendlyName") != TV_NAME:
        return None
    if device.findtext("{*}manufacturer") != "Xiaomi":
        return None
    for service in device.findall("./{*}serviceList/{*}service"):
        kind = service.findtext("{*}serviceType", "")
        if ":RenderingControl:" in kind:
            endpoint = urljoin(location, service.findtext("{*}controlURL", ""))
            if urlsplit(endpoint).netloc == urlsplit(location).netloc:
                return urlsplit(location).hostname, endpoint, kind
    return None


def find_tv():
    try:
        if LAST_KNOWN and (tv := description(LAST_KNOWN)):
            return tv
    except (OSError, ET.ParseError):
        pass
    query = (
        'M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\n'
        'MAN: "ssdp:discover"\r\nMX: 1\r\n'
        'ST: urn:schemas-upnp-org:device:MediaRenderer:1\r\n\r\n'
    )
    with socket(AF_INET, SOCK_DGRAM) as discovery:
        discovery.settimeout(0.25)
        discovery.sendto(query.encode("ascii"), ("239.255.255.250", 1900))
        deadline = monotonic() + 2
        checked = set()
        while monotonic() < deadline:
            try:
                data, (source, _) = discovery.recvfrom(8192)
            except TimeoutError:
                continue
            for line in data.decode("latin1").splitlines():
                name, _, value = line.partition(":")
                if name.lower() != "location":
                    continue
                location = value.strip()
                address = urlsplit(location)
                if (location in checked or address.scheme != "http" or address.hostname != source
                        or not IPv4Address(source).is_private):
                    continue
                checked.add(location)
                try:
                    if tv := description(location):
                        return tv
                except (OSError, ET.ParseError):
                    continue
    raise RuntimeError("局域网里没有找到已知的客厅电视。")


def get_volume(endpoint, kind):
    body = (
        f'<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body>'
        f'<u:GetVolume xmlns:u="{kind}"><InstanceID>0</InstanceID>'
        '<Channel>Master</Channel></u:GetVolume></s:Body></s:Envelope>'
    )
    request = Request(endpoint, body.encode("ascii"), {
        "Content-Type": "text/xml; charset=utf-8",
        "SOAPAction": f'"{kind}#GetVolume"',
    })
    with HTTP.open(request, timeout=2) as response:
        volume = ET.fromstring(response.read()).findtext(".//{*}CurrentVolume")
    if volume is None or not volume.isdigit() or int(volume) > 100:
        raise RuntimeError("电视没有返回有效音量。")
    return int(volume)


def key_frame(key, action, sequence):
    # MiLink framing: https://github.com/EndLess728/MiTV-Remote#how-it-works
    values = {1: 0, 2: action, 3: key, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 10: -1, 11: 0x101}
    data = b"".join(pack(">Bq" if tag in (7, 8) else ">Bi", tag, value) for tag, value in values.items())
    payload = pack(">BIH", 1, sequence, len(data)) + data
    return pack(">BH", 4, len(payload)) + payload


def change_volume(host, endpoint, kind, current, target):
    if current == target:
        return current
    with create_connection((host, 6091), timeout=2) as remote:
        for sequence in range(1, abs(current - target) + 1):
            step = 1 if current < target else -1
            key = 24 if step == 1 else 25
            remote.sendall(key_frame(key, 0, 2 * sequence - 1) + key_frame(key, 1, 2 * sequence))
            for _ in range(6):
                sleep(0.15)
                observed = get_volume(endpoint, kind)
                if observed != current:
                    break
            if observed != current + step:
                raise RuntimeError(f"电视回读音量为 {observed}，已停止发送遥控指令。")
            current = observed
    return current


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("status", "set", "step", "power-key"))
    parser.add_argument("value", type=int, nargs="?")
    options = parser.parse_args()
    if (options.action in ("status", "power-key")) != (options.value is None):
        parser.error("status 和 power-key 无需数值，set 和 step 需要整数。")
    if options.action == "set" and not 0 <= options.value <= 100:
        parser.error("目标音量应在 0 到 100 之间。")
    host, endpoint, kind = find_tv()
    if options.action == "power-key":
        with create_connection((host, 6091), timeout=2) as remote:
            remote.sendall(key_frame(26, 0, 1) + key_frame(26, 1, 2))
        print("已向客厅电视发送一次电源键。")
        return
    before = get_volume(endpoint, kind)
    print(f"当前音量: {before}", flush=True)
    if options.action != "status":
        target = options.value if options.action == "set" else max(0, min(100, before + options.value))
        after = change_volume(host, endpoint, kind, before, target)
        print(f"已确认音量: {after}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, ValueError, ET.ParseError) as error:
        raise SystemExit(str(error)) from None
