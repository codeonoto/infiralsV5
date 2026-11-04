#!/bin/sh
set -eu
marker=/run/infirals-minecraft-deploy-resume
if test -f "$marker"; then
  systemctl start infirals-minecraft.service
  rm -- "$marker"
fi
