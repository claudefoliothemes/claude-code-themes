# System Monitor theme: the Linux reader. Prints one line every 5 seconds:
#   S|cpu %|clock MHz|cpu temp C|memory used MB|memory total MB|gpu %, gpu temp C, vram used MB, vram total MB
# A reading this machine cannot give is left empty. Reads only; changes nothing.
smi=$(command -v nvidia-smi 2>/dev/null)
ticks() { awk '/^cpu /{t=0; for(i=2;i<=9;i++) t+=$i; print t, $5+$6}' /proc/stat; }
set -- $(ticks); pt=$1; pi=$2
sleep 1
while :; do
  set -- $(ticks); t=$1; i=$2
  cpu=''
  [ "$t" -gt "$pt" ] && cpu=$(( (100 * ((t - pt) - (i - pi))) / (t - pt) ))
  pt=$t; pi=$i
  mhz=$(awk -F: '/^cpu MHz/{s+=$2; n++} END{if(n) printf "%d", s/n}' /proc/cpuinfo)
  # CPU temperature: the chip's own sensor if the kernel names one, else the first thermal zone.
  temp=''
  for h in /sys/class/hwmon/hwmon*; do
    case "$(cat "$h/name" 2>/dev/null)" in
      coretemp|k10temp|zenpower|cpu_thermal|cpu-thermal) [ -r "$h/temp1_input" ] && temp=$(( $(cat "$h/temp1_input") / 1000 )); break;;
    esac
  done
  [ -z "$temp" ] && [ -r /sys/class/thermal/thermal_zone0/temp ] && temp=$(( $(cat /sys/class/thermal/thermal_zone0/temp) / 1000 ))
  mem=$(awk '/^MemTotal/{t=$2} /^MemAvailable/{a=$2} END{printf "%d|%d", (t-a)/1024, t/1024}' /proc/meminfo)
  # Graphics: an NVIDIA card through its own tool, else an AMD card through the kernel.
  gpu=''
  if [ -n "$smi" ]; then
    gpu=$("$smi" --query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total --format=csv,noheader,nounits 2>/dev/null | head -n 1)
  else
    for d in /sys/class/drm/card?/device; do
      [ -r "$d/gpu_busy_percent" ] || continue
      gt=''
      for g in "$d"/hwmon/hwmon*/temp1_input; do [ -r "$g" ] && gt=$(( $(cat "$g") / 1000 )); done
      vu=''; vt=''
      [ -r "$d/mem_info_vram_used" ] && vu=$(( $(cat "$d/mem_info_vram_used") / 1048576 )) && vt=$(( $(cat "$d/mem_info_vram_total") / 1048576 ))
      gpu="$(cat "$d/gpu_busy_percent"), $gt, $vu, $vt"
      break
    done
  fi
  echo "S|$cpu|$mhz|$temp|$mem|$gpu" || exit
  sleep 5
done
