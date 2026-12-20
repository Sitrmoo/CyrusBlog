import { PostCard } from "@/components/post-card";
import { renderBody } from "@/lib/markdown";
import { getCardData } from "@/lib/posts";

/**
 * 正文渲染。
 *
 * 后台预览走的是同一个组件、同一条管线、同一个 .post-content 容器，
 * 所以「预览看到什么」和「线上是什么」在结构上就是同一份东西。
 */
export async function Prose({ source }: { source: string }) {
  const blocks = await renderBody(source);

  return (
    <div className="post-content">
      {blocks.map((block, index) =>
        block.type === "html" ? (
          <div
            key={index}
            className={block.align === "right" ? "text-right" : undefined}
            dangerouslySetInnerHTML={{ __html: block.html }}
          />
        ) : (
          <CardSlot key={index} slug={block.slug} />
        ),
      )}
    </div>
  );
}

async function CardSlot({ slug }: { slug: string }) {
  const data = await getCardData(slug);
  return <PostCard data={data} />;
}
