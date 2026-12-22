O=/home/claude/perun/public/codex; mkdir -p $O/pantheon $O/sanctuaries $O/relics
for n in perun veles mokos dazbog stribog khors simargl svarog svantovit triglav arkona wolin szczecin kumir srebrna-glava zlati-brki stirje-obrazi zlati-idol; do
case $n in arkona|wolin|szczecin) d=sanctuaries;; kumir|srebrna-glava|zlati-brki|stirje-obrazi|zlati-idol) d=relics;; *) d=pantheon;; esac
./art $n /tmp/$n.ppm 2160 2700 11 0; ./art $n /tmp/$n-t.ppm 960 960 9 1
python3 -I -c "
import cv2,sys
n,o=sys.argv[1:]
a=cv2.resize(cv2.imread(f'/tmp/{n}.ppm'),(1080,1350),interpolation=cv2.INTER_AREA);cv2.imwrite(f'{o}/{n}-illustration.webp',a,[cv2.IMWRITE_WEBP_QUALITY,72])
a=cv2.resize(cv2.imread(f'/tmp/{n}-t.ppm'),(480,480),interpolation=cv2.INTER_AREA);cv2.imwrite(f'{o}/{n}-thumbnail.webp',a,[cv2.IMWRITE_WEBP_QUALITY,72])" $n $O/$d; rm /tmp/$n*.ppm; done; echo done; du -sh $O; ls -la $O/pantheon | head -5
