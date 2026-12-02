# System Monitor theme: the Mac reader. Prints one line every 5 seconds:
#   S|cpu %|clock MHz|cpu temp C|memory used MB|memory total MB|gpu
# macOS gives no temperature or graphics reading without an administrator password, so those
# stay empty, and Apple chips report no clock speed. Reads only; changes nothing.
total=$(( $(sysctl -n hw.memsize 2>/dev/null || echo 0) / 1048576 ))
hz=$(sysctl -n hw.cpufrequency 2>/dev/null)
mhz=''
[ -n "$hz" ] && mhz=$(( hz / 1000000 ))
while :; do
  # top's second sample is the load over the last second; the first is an average since boot.
  cpu=$(top -l 2 -n 0 -s 1 2>/dev/null | awk '/^CPU usage/{v=$7; sub("%","",v); idle=v} END{if(idle!="") printf "%d", 100-idle}')
  used=$(vm_stat 2>/dev/null | awk '/page size of/{ps=$8} /^Pages active/{a=$3} /^Pages wired down/{w=$4} /^Pages occupied by compressor/{c=$5} END{if(ps) printf "%d", (a+w+c)*ps/1048576}')
  echo "S|$cpu|$mhz||$used|$total|" || exit
  sleep 4
done
