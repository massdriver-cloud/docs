import React from "react";
import d from "../Diagrams/styles.module.css";
import { Figure, Box, Arrow, Label } from "../Diagrams/primitives";
import s from "./styles.module.css";

const LABEL =
  "A bundle and its resource types are published to a repository. Adding the bundle to a project's blueprint makes a component. Each environment of the project, such as dev, staging, and production, has one instance of each component. Changes move from one environment to the next by promotion. Each deployment of an instance runs the bundle's IaC with that instance's params and connections, and produces resources that the resource type validates and other instances connect to.";

function Env({ x, y, w, name, tone = "well", pillW = 64 }) {
  const px = x + w - 2 * pillW - 20;
  return (
    <g>
      <Box x={x} y={y} w={w} h={52} tone={tone} lines={[["heading", name]]} top={31} />
      <Box x={px} y={y + 10} w={pillW} h={32} lines={[["name", "db"]]} top={21} center />
      <Box x={px + pillW + 8} y={y + 10} w={pillW} h={32} lines={[["name", "api"]]} top={21} center />
    </g>
  );
}

function Wide() {
  return (
    <Figure uid="home-fit" width={720} height={372} label={LABEL}>
      <Label x={8} y={18} kind="heading" anchor="start">REPOSITORY</Label>
      <Label x={232} y={18} kind="heading" anchor="start">PROJECT BLUEPRINT</Label>
      <Label x={466} y={18} kind="heading" anchor="start">ENVIRONMENTS</Label>

      <Box x={8} y={32} w={190} h={84} tone="accent" lines={[["heading", "BUNDLE"], ["name", "aws-rds-postgres"], ["muted", "IaC, params schema,"], ["muted", "connections, outputs"]]} />
      <Box x={8} y={154} w={190} h={84} lines={[["heading", "RESOURCE TYPE"], ["name", "postgres"], ["muted", "JSON Schema contract"], ["muted", "for what flows between"]]} />
      <Arrow dashed d="M 103 152 L 103 118" />
      <Label x={112} y={140} anchor="start">types its outputs</Label>

      <rect className={d.well} x={232} y={32} width={200} height={206} rx={6} />
      <Box x={248} y={48} w={168} h={62} lines={[["heading", "COMPONENT"], ["name", "db"], ["muted", "aws-rds-postgres"]]} />
      <Box x={248} y={160} w={168} h={62} lines={[["heading", "COMPONENT"], ["name", "api"], ["muted", "aws-ecs-service"]]} />
      <Arrow tone="Accent" d="M 332 110 L 332 158" />
      <Label x={340} y={138} kind="accentSmall" anchor="start">postgres</Label>
      <Arrow tone="Accent" d="M 198 66 C 222 66, 224 79, 246 79" />

      <Env x={466} y={32} w={246} name="DEV" />
      <Env x={466} y={110} w={246} name="STAGING" />
      <Env x={466} y={188} w={246} name="PRODUCTION" tone="accent" />
      <Arrow tone="Accent" d="M 482 84 L 482 108" />
      <Arrow tone="Accent" d="M 482 162 L 482 186" />
      <Label x={490} y={100} kind="accentSmall" anchor="start">promote</Label>
      <Label x={490} y={178} kind="accentSmall" anchor="start">promote, approve</Label>
      <Arrow d="M 432 136 L 464 136" />
      <Label x={448} y={256}>one instance per component, per environment</Label>

      <Box x={466} y={276} w={246} h={84} tone="accent" lines={[["heading", "DEPLOYMENT"], ["body", "provision, plan, decommission"], ["muted", "runs the bundle's IaC with"], ["muted", "the instance's params"]]} />
      <Arrow tone="Accent" d="M 680 240 L 680 274" />

      <Box x={8} y={276} w={190} h={84} lines={[["heading", "RESOURCE"], ["name", "prod-db"], ["muted", "validated by its type,"], ["muted", "connected downstream"]]} />
      <Arrow tone="Accent" d="M 464 318 L 200 318" />
      <Label x={332} y={310} kind="accentSmall">produces</Label>
      <Arrow dashed d="M 103 238 L 103 274" />
    </Figure>
  );
}

function Narrow() {
  return (
    <Figure uid="home-fit-narrow" width={360} height={712} label={LABEL}>
      <Label x={8} y={18} kind="heading" anchor="start">REPOSITORY</Label>
      <Box x={8} y={30} w={168} h={84} tone="accent" lines={[["heading", "BUNDLE"], ["name", "aws-rds-postgres"], ["muted", "IaC, params schema,"], ["muted", "connections, outputs"]]} />
      <Box x={184} y={30} w={168} h={84} lines={[["heading", "RESOURCE TYPE"], ["name", "postgres"], ["muted", "JSON Schema contract"], ["muted", "for connections"]]} />

      <Arrow tone="Accent" d="M 92 114 L 92 162" />
      <Label x={100} y={142} kind="accentSmall" anchor="start">add to a blueprint</Label>

      <Label x={8} y={156} kind="heading" anchor="start">PROJECT</Label>
      <rect className={d.well} x={8} y={164} width={344} height={92} rx={6} />
      <Box x={20} y={178} w={148} h={62} lines={[["heading", "COMPONENT"], ["name", "db"], ["muted", "aws-rds-postgres"]]} />
      <Box x={192} y={178} w={148} h={62} lines={[["heading", "COMPONENT"], ["name", "api"], ["muted", "aws-ecs-service"]]} />
      <Arrow tone="Accent" d="M 168 209 L 190 209" />

      <Arrow d="M 180 256 L 180 296" />
      <Label x={188} y={280} anchor="start">one instance per component</Label>

      <Label x={8} y={290} kind="heading" anchor="start">ENVIRONMENTS</Label>
      <Env x={8} y={298} w={344} name="DEV" pillW={72} />
      <Env x={8} y={380} w={344} name="STAGING" pillW={72} />
      <Env x={8} y={462} w={344} name="PRODUCTION" tone="accent" pillW={72} />
      <Arrow tone="Accent" d="M 24 350 L 24 378" />
      <Arrow tone="Accent" d="M 24 432 L 24 460" />
      <Label x={32} y={368} kind="accentSmall" anchor="start">promote</Label>
      <Label x={32} y={450} kind="accentSmall" anchor="start">promote, approve</Label>

      <Arrow tone="Accent" d="M 180 514 L 180 542" />
      <Box x={8} y={544} w={344} h={66} tone="accent" lines={[["heading", "DEPLOYMENT"], ["body", "provision, plan, decommission"], ["muted", "runs the bundle's IaC with the instance's params"]]} />
      <Arrow tone="Accent" d="M 180 610 L 180 638" />
      <Label x={188} y={628} kind="accentSmall" anchor="start">produces</Label>
      <Box x={8} y={640} w={344} h={66} lines={[["heading", "RESOURCE"], ["name", "prod-db"], ["muted", "validated by postgres, connected downstream"]]} />
    </Figure>
  );
}

export default function HowItFits() {
  return (
    <div className={s.fit}>
      <div className={s.fitWide}>
        <Wide />
      </div>
      <div className={s.fitNarrow}>
        <Narrow />
      </div>
    </div>
  );
}
