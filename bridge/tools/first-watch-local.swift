// Optional, offline playtest only. Read one fictional exchange on stdin.
// Keep the same finite decisions that the bridge sends to hosted models.
import Foundation
import FoundationModels

if CommandLine.arguments.contains("--check") {
    guard case .available = SystemLanguageModel.default.availability else { exit(1) }
    exit(0)
}

let raw=FileHandle.standardInput.readDataToEndOfFile()
struct Descriptor:Decodable { let type:String?; let `enum`:[String]?; let const:String? }
struct Job:Decodable { let instructions:String; let prompt:String; let schema:[String:Descriptor] }

do {
    let job=try JSONDecoder().decode(Job.self,from:raw)
    let fields = ["decision","grounded","evidence","match","reason","question","line","emotion"].filter{job.schema[$0] != nil}
    let props=fields.map{key -> DynamicGenerationSchema.Property in
        let item=job.schema[key]!
        let choices=item.enum ?? item.const.map{[$0]}
        let type:DynamicGenerationSchema
        if let values=choices { type = DynamicGenerationSchema(name:key+"Options", anyOf:values) }
        else if item.type=="boolean" { type = DynamicGenerationSchema(type:Bool.self) }
        else { type = DynamicGenerationSchema(type:String.self) }
        return DynamicGenerationSchema.Property(name:key,schema:type)
    }
    let schema=try GenerationSchema(root:DynamicGenerationSchema(name:"OfficerResponse",properties:props),dependencies:[])
    let session=LanguageModelSession(instructions:job.instructions)
    let options = GenerationOptions(samplingMode: .greedy, maximumResponseTokens: 290)
    let reply = try await session.respond(to: job.prompt, schema: schema, options: options)
    print(reply.content.jsonString)
} catch {
    FileHandle.standardError.write(Data("Local inference unavailable.\n".utf8))
    exit(1)
}
